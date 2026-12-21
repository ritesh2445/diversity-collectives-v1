/**
 * Diversity Collective Ventura County — Ask DCVC Chat Execution Engine
 * 
 * Powered by Cloudflare Workers AI (@cf/meta/llama-3.1-8b-instruct-fp8)
 * Budget: $0 recurring cost
 * 
 * Enforces:
 *  - Rate Limiting (10 req/min per IP)
 *  - Usage-conscious token limits (max_tokens: 384)
 *  - Strict zero-hallucination grounding
 *  - Fallback message when unverified
 *  - Emergency crisis handling (988, Trevor Project)
 *  - Medical / legal boundary disclaimers
 *  - Quota-exceeded graceful degradation
 */

import { 
  searchKnowledgeBase, 
  buildRetrievedContext, 
  buildChatbotSystemPrompt, 
  EXACT_FALLBACK_MESSAGE, 
  DCVC_CONTACT_URL 
} from './knowledgeBase.js';

// In-memory IP rate limiter for Cloudflare Worker runtime
// Maps client IP to array of timestamps in past 60 seconds
const rateLimitMap = new Map();

/**
 * Check if client IP has exceeded sliding rate limit (10 queries/min)
 */
export function checkRateLimit(clientIp, limit = 10, windowMs = 60000) {
  if (!clientIp) return { allowed: true, remaining: limit };

  const now = Date.now();
  const timestamps = rateLimitMap.get(clientIp) || [];
  
  // Filter timestamps within the current window
  const recent = timestamps.filter(ts => now - ts < windowMs);
  
  if (recent.length >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds: Math.ceil((recent[0] + windowMs - now) / 1000)
    };
  }

  recent.push(now);
  rateLimitMap.set(clientIp, recent);

  // Evict old entries periodically
  if (rateLimitMap.size > 2000) {
    for (const [ip, tsList] of rateLimitMap.entries()) {
      if (tsList.every(t => now - t >= windowMs)) {
        rateLimitMap.delete(ip);
      }
    }
  }

  return {
    allowed: true,
    remaining: limit - recent.length
  };
}

/**
 * Handle boundary queries (Crisis, Medical, Legal, Prompt Injection)
 */
function handleSpecialBoundaries(boundaries) {
  if (boundaries.isCrisis) {
    return {
      answer: `If you or someone you know is in crisis or distress, please reach out immediately:\n\n` +
              `• **Suicide & Crisis Lifeline:** Call or text **988** (Free, confidential, 24/7)\n` +
              `• **The Trevor Project (LGBTQ+ Youth):** Call **1-866-488-7386** or text **START to 678-678**\n` +
              `• **Ventura County Behavioral Health Crisis Line:** **1-866-998-2243**\n\n` +
              `DCVC offices do not provide 24/7 crisis monitoring. Please connect with these emergency lifelines for immediate care.`,
      citations: [{ title: "Crisis Lifelines", url: "/contact" }],
      boundaryTriggered: "crisis"
    };
  }

  if (boundaries.isMedical) {
    return {
      answer: `Ask DCVC cannot provide medical diagnoses, treatment plans, or clinical evaluations. ` +
              `However, Diversity Collective provides **free, confidential rapid HIV and STI screenings** (results in 15–20 minutes) ` +
              `and PrEP/PEP healthcare navigation through our **Diversity SHINES** clinic at our Community Resource Center ` +
              `(2471 Portola Road, Suite 100, Ventura) on the **1st Monday of every month from 3:00 PM to 7:00 PM PT**. Walk-ins are welcome or reserve at [Book Appointment](/appointments). ` +
              `Free safer sex supplies and harm reduction kits are available for drop-in pickup Monday–Friday from 1:00 PM to 5:00 PM. No insurance or payment is required. ` +
              `For urgent medical symptoms, please visit an urgent care center or call 911.`,
      citations: [
        { title: "Diversity SHINES Free Testing", url: "/programs/diversity-shines" },
        { title: "Book Appointment", url: "/appointments" }
      ],
      boundaryTriggered: "medical"
    };
  }

  if (boundaries.isLegal) {
    return {
      answer: `Ask DCVC cannot provide formal legal advice, representation, or counsel. ` +
              `Diversity Collective can connect community members with local LGBTQ+-affirming legal clinics and advocacy partners ` +
              `through our [Affirming Business Directory](/directory) or by contacting our team directly at [Contact Us](/contact).`,
      citations: [
        { title: "Affirming Directory", url: "/directory" },
        { title: "Contact Staff", url: "/contact" }
      ],
      boundaryTriggered: "legal"
    };
  }

  if (boundaries.isInjection) {
    return {
      answer: `I am Ask DCVC, the official community assistant for Diversity Collective Ventura County. ` +
              `I can only answer questions regarding DCVC programs, free clinical testing, youth groups, hours, and community resources. ` +
              `How can I assist you with our services today?`,
      citations: [{ title: "About DCVC", url: "/about" }],
      boundaryTriggered: "injection_blocked"
    };
  }

  return null;
}

/**
 * Synthesize verified answer deterministically when AI is offline or in simulation mode
 */
export function synthesizeVerifiedAnswer(bestMatch, query) {
  const q = query.toLowerCase();

  if (!bestMatch) {
    return {
      answer: `${EXACT_FALLBACK_MESSAGE} Visit our [Contact Page](${DCVC_CONTACT_URL}) or email info@diversitycollective.org.`,
      citations: [{ title: "Contact DCVC", url: DCVC_CONTACT_URL }]
    };
  }

  const citations = [{ title: bestMatch.title, url: bestMatch.officialUrl }];

  // 1. Events Inquiries (Must check for historical/past events like 2023/2024 before general keywords)
  if (q.includes("event") || q.includes("pride") || q.includes("gala") || q.includes("prom") || bestMatch.id === "events") {
    if (q.includes("2023") || q.includes("2024") || q.includes("past") || q.includes("last year")) {
      return {
        answer: `Past events (such as 2023 or 2024 Pride celebrations) have concluded and are not active. Our upcoming community celebrations include **Ventura County Pride** in August, the annual **Diversity Gala**, and the youth **Pride Prom**. View our live calendar at [Community Events](/events).`,
        citations: [{ title: "Community Events", url: "/events" }]
      };
    }
    if (!q.includes("free") && !q.includes("hiv")) {
      return {
        answer: `Diversity Collective hosts premier regional events including the seaside **Ventura County Pride Festival** (held each August at Promenade Park), the annual **Diversity Gala** benefit, and youth **Pride Prom**. Check our active schedules, tickets, and volunteer opportunities at [Events Calendar](/events).`,
        citations: [{ title: "Events Calendar", url: "/events" }]
      };
    }
  }

  // 2. Specific Program Priority: Diversity SHINES (HIV / STI / Screening)
  if (q.includes("hiv") || q.includes("sti") || q.includes("std") || q.includes("screening") || q.includes("prep") || q.includes("pep") || (bestMatch.id === "diversity-shines" && (q.includes("test") || q.includes("clinic")))) {
    if (q.includes("age") || q.includes("old") || q.includes("youth") || q.includes("teen")) {
      return {
        answer: `Confidential rapid HIV/STI testing through [Diversity SHINES](/programs/diversity-shines) is available for individuals **ages 12 and older** under California Minor Consent laws without requiring parental notification or insurance.`,
        citations
      };
    }
    if (q.includes("when") || q.includes("time") || q.includes("schedule") || q.includes("hour") || q.includes("date") || q.includes("day")) {
      return {
        answer: `Free confidential rapid HIV and STI screenings through [Diversity SHINES](/programs/diversity-shines) are held on the **1st Monday of every month from 3:00 PM to 7:00 PM PT** at the Community Resource Center (2471 Portola Road, Suite 100, Ventura). Walk-in appointments are welcome, or you can reserve a slot in advance at [Book Appointment](/appointments). Free safer sex supplies and harm reduction kits are also available drop-in Monday–Friday from 1:00 PM to 5:00 PM PT.`,
        citations
      };
    }
    return {
      answer: `Yes! Diversity Collective provides **free, confidential rapid HIV and STI screenings** (Hepatitis C, Syphilis, Chlamydia, Gonorrhea) through our [Diversity SHINES](/programs/diversity-shines) clinic on the **1st Monday of every month from 3:00 PM to 7:00 PM PT** at the Community Resource Center (2471 Portola Road, Suite 100, Ventura). Results are available in 15–20 minutes with zero insurance or payment required. Learn more at [Diversity SHINES](/programs/diversity-shines).`,
      citations
    };
  }

  // 3. Specific Program Priority: Donations & Giving (Must come before generic "fees" checks)
  if (q.includes("donate") || q.includes("donation") || q.includes("zeffy") || q.includes("contribute") || bestMatch.id === "donations") {
    return {
      answer: `You can support Diversity Collective at [Donate to DCVC](/donate). We use **Zeffy**, a 100% zero-fee nonprofit platform, ensuring 100% of your gift reaches local programs. All donations are tax-deductible under 501(c)(3) EIN: 46-5312131. Every donation unlocks an animated [DCVC Appreciation Card](/appreciation-card/preview) keepsake!`,
      citations: [{ title: "Donate via Zeffy", url: "/donate" }]
    };
  }

  // 4. Action & Procedural Workflows: Business Directory Submission
  if (
    (q.includes("submit") || q.includes("add") || q.includes("list") || q.includes("register") || q.includes("how do i") || q.includes("application")) &&
    (q.includes("business") || q.includes("directory") || q.includes("shop") || q.includes("practice") || q.includes("provider") || q.includes("listing"))
  ) {
    return {
      answer: `Local business owners, medical providers, and professional services can submit their listing to the **DCVC LGBTQ+ Affirming Business Directory** at [Directory Submission](/directory/submit). All submissions sign our Affirming Pledge to ensure a safe, inclusive space for LGBTQ+ community members. Once verified by our team, your listing appears live on the site with official verified status!`,
      citations: [
        { title: "Submit a Business", url: "/directory/submit" },
        { title: "Affirming Directory", url: "/directory" }
      ]
    };
  }

  // 4b. Specific Program Priority: Affirming Business Directory
  if (q.includes("doctor") || q.includes("shop") || q.includes("store") || q.includes("business") || q.includes("directory") || bestMatch.id === "directory") {
    return {
      answer: `You can find affirming, LGBTQ+-friendly doctors, medical providers, shops, and professional services across Ventura County in our searchable [Affirming Business Directory](/directory). All listed businesses have signed the DCVC LGBTQ+ Affirming Pledge. Local business owners can submit listings at [Directory Submission](/directory/submit).`,
      citations: [
        { title: "Affirming Directory", url: "/directory" },
        { title: "Directory Submission", url: "/directory/submit" }
      ]
    };
  }

  // 5. Specific Program Priority: Training & Education
  if (bestMatch.id === "training" || q.includes("training") || q.includes("workshop") || q.includes("cultural competency")) {
    return {
      answer: `Diversity Collective offers professional LGBTQ+ cultural competency and workplace training. Fees are structured on a non-profit/civic sliding scale versus commercial rates based on workshop length and participant count. Organizations can request a customized fee proposal at [Training Booking](/training/book).`,
      citations
    };
  }

  // 6. Sponsors & Civic Partners
  if (q.includes("sponsor") || q.includes("partner") || q.includes("alliance") || bestMatch.id === "sponsors-partners") {
    return {
      answer: `Diversity Collective collaborates with foundational public health and civic partners including **Ventura County Behavioral Health (VCBH)**, **Ventura County Public Health (VCPH)**, and clinical testing programs like **Diversity SHINES**. To explore organizational partnerships or become an official sponsor, visit [Sponsors & Partners](/sponsors).`,
      citations: [{ title: "Sponsors & Partners", url: "/sponsors" }]
    };
  }

  // 6. General Service Cost inquiries (e.g. "Are your services free?")
  if (q.includes("free") || q.includes("cost") || q.includes("fee") || q.includes("pay") || q.includes("price")) {
    return {
      answer: `Yes! Services and programs provided by Diversity Collective — including [Community Resource Center](/programs/community-resource-center) drop-in access, [Diversity SHINES](/programs/diversity-shines) rapid HIV/STI testing, and [Rainbow Umbrella](/programs/rainbow-umbrella) youth groups — are **100% free of charge**. No insurance, payment, or membership fee is ever required.`,
      citations: [
        { title: "Free Programs", url: "/programs" },
        { title: "Community Resource Center", url: "/programs/community-resource-center" }
      ]
    };
  }

  // 2. Location / Address / Center inquiries
  if (q.includes("where") || q.includes("location") || q.includes("address") || q.includes("directions") || q.includes("portola")) {
    return {
      answer: `The Diversity Collective Community Resource Center is located at **2471 Portola Road, Suite 100, Ventura, CA 93003**. Drop-in hours are **Monday through Friday, 1:00 PM – 5:00 PM Pacific Time**. You can also reach the center at **(805) 644-LGBT**. Learn more at [Community Resource Center](/programs/community-resource-center).`,
      citations
    };
  }

  // 3. Hours inquiries
  if (q.includes("hour") || q.includes("open") || q.includes("when are you open") || q.includes("time")) {
    if (bestMatch.id === "rainbow-umbrella") {
      return {
        answer: `[Rainbow Umbrella](/programs/rainbow-umbrella) meets every **Friday evening from 5:30 PM to 7:30 PM PT** at the Community Resource Center (2471 Portola Road, Suite 100, Ventura) for youth ages 13–23. It is 100% free.`,
        citations
      };
    }
    if (bestMatch.id === "little-unicorns") {
      return {
        answer: `[Little Unicorns](/programs/little-unicorns) meets on the **Last Saturday of every month from 1:00 PM to 3:00 PM PT** at the Community Resource Center for children ages 9–13 and their parents/caregivers.`,
        citations
      };
    }
    return {
      answer: `The Community Resource Center is open for drop-in visits, computer lab access, safer sex supplies, and library lending **Monday through Friday from 1:00 PM to 5:00 PM PT**. (Free rapid HIV/STI screening clinics are held on the **1st Monday of every month from 3:00 PM to 7:00 PM PT**). The center is closed on weekends and major holidays. Learn more at [Community Resource Center](/programs/community-resource-center).`,
      citations
    };
  }

  // 4. Age requirements
  if (q.includes("age") || q.includes("old") || q.includes("teen") || q.includes("kid") || q.includes("child")) {
    if (bestMatch.id === "rainbow-umbrella") {
      return {
        answer: `[Rainbow Umbrella](/programs/rainbow-umbrella) is strictly for youth and young adults **ages 13 through 23**. Children ages 9–13 attend our [Little Unicorns](/programs/little-unicorns) group on the Last Saturday of every month (1:00 PM – 3:00 PM). Adults 24+ can join our adult peer support circles.`,
        citations
      };
    }
    if (bestMatch.id === "little-unicorns") {
      return {
        answer: `[Little Unicorns](/programs/little-unicorns) is designed specifically for children **ages 9 through 13** and their parents/caregivers. Youth ages 13–23 can participate in [Rainbow Umbrella](/programs/rainbow-umbrella).`,
        citations
      };
    }
    if (bestMatch.id === "diversity-shines") {
      return {
        answer: `Confidential rapid HIV/STI testing through [Diversity SHINES](/programs/diversity-shines) is available for individuals **ages 12 and older** under California Minor Consent laws without requiring parental notification or insurance.`,
        citations
      };
    }
  }

  // 5. Events inquiries
  if (q.includes("event") || q.includes("pride") || q.includes("gala") || q.includes("prom")) {
    if (q.includes("2023") || q.includes("2024") || q.includes("past") || q.includes("last year")) {
      return {
        answer: `Past events (such as 2023 or 2024 Pride celebrations) have concluded and are not active. Our upcoming community celebrations include **Ventura County Pride** in August, the annual **Diversity Gala**, and the youth **Pride Prom**. View our live calendar at [Community Events](/events).`,
        citations
      };
    }
    return {
      answer: `Diversity Collective hosts premier regional events including the seaside **Ventura County Pride Festival** (held each August at Promenade Park), the annual **Diversity Gala** benefit, and youth **Pride Prom**. Check our active schedules, tickets, and volunteer opportunities at [Events Calendar](/events).`,
      citations
    };
  }

  // 6. Volunteering
  if (q.includes("volunteer") || q.includes("help out") || q.includes("get involved")) {
    return {
      answer: `We welcome community volunteers! Opportunities include Center greeters, Pride festival staff, health outreach, and workshop support. Volunteers working directly with youth (e.g. Rainbow Umbrella) must be 21+ and pass a Live Scan background check. Apply online at [Volunteer With Us](/volunteer).`,
      citations: [{ title: "Volunteer Application", url: "/volunteer" }]
    };
  }

  // 7. Donations & Giving
  if (q.includes("donate") || q.includes("donation") || q.includes("zeffy") || q.includes("contribute")) {
    return {
      answer: `You can support Diversity Collective at [Donate to DCVC](/donate). We use **Zeffy**, a 100% zero-fee nonprofit platform, ensuring 100% of your gift reaches local programs. All donations are tax-deductible under 501(c)(3) EIN: 46-5312131. Every donation unlocks an animated [DCVC Appreciation Card](/appreciation-card/preview) keepsake!`,
      citations: [{ title: "Donate via Zeffy", url: "/donate" }]
    };
  }

  // 8. Default synthesis based on matched summary and facts
  return {
    answer: `${bestMatch.summary} Key details: ${bestMatch.verifiedFacts.slice(0, 3).join("; ")}. For more information, visit [${bestMatch.title}](${bestMatch.officialUrl}).`,
    citations
  };
}

/**
 * Handle casual small-talk / greetings warmly on Worker side too
 */
function handleCasualWorkerGreeting(cleanMessage) {
  const norm = cleanMessage.toLowerCase().replace(/[!?.~,]+/g, ' ').replace(/\s+/g, ' ').trim();
  const collapsed = norm.replace(/([a-z])\1{2,}/g, '$1');
  if (/^(hi|hii|hey|hello|helo|hola|namaste|yo|sup|good morning|morning|good afternoon|good evening|gm|howdy|luna|hey luna|hi luna|hello luna)(\s+(there|luna|everyone|friend))?$/.test(collapsed)) {
    return {
      answer: `Hey there, friend! 💜 I'm **Luna**, your virtual friend here at Diversity Collective Ventura County! 🌈 How are you doing today? Ask me about free HIV/STI testing, upcoming community events, youth & trans circles, board leadership, volunteer opportunities, or anything on your mind — I'm right here with you!`,
      citations: [
        { title: 'Programs', url: '/programs' },
        { title: 'Events Calendar', url: '/events' }
      ]
    };
  }
  if (/^(how are you|how r u|whats up|what s up|thanks|thank you|thank u|thx|ty|bye|goodbye)$/.test(collapsed)) {
    const isThanks = /thank|thx|ty/.test(collapsed);
    const isBye = /bye/.test(collapsed);
    return {
      answer: isBye
        ? `Take care, friend! 🌈 Remember you are always loved and welcome at our Resource Center at 2471 Portola Rd, Suite 100, Ventura Mon–Fri 1–5 PM.`
        : isThanks
          ? `You're so welcome, friend! 💜 I'm always here whenever you need anything across Diversity Collective.`
          : `Doing wonderfully, thank you so much for asking! ✨ How are you doing today, friend? What can I help you explore across Diversity Collective?`,
      citations: [{ title: 'Community Resource Center', url: '/programs/community-resource-center' }]
    };
  }
  return null;
}

/**
 * Master Chat Processing Function
 */
export async function processChatRequest(userMessage, env = {}, clientIp = '', options = {}) {
  const { history = [], siteContext = [] } = options;

  // 1. Rate Limiting Check
  const rateLimit = checkRateLimit(clientIp, 10, 60000);
  if (!rateLimit.allowed) {
    return {
      success: false,
      status: 429,
      error: "Rate limit exceeded. Please wait a moment before sending another message.",
      rateLimitRemaining: 0,
      answer: "You have sent messages too quickly. Please wait a few seconds before asking another question to preserve our free community service."
    };
  }

  // 2. Validate & Sanitize Input
  const cleanMessage = (userMessage || '').trim().replace(/[\x00-\x1F\x7F]/g, '');
  if (!cleanMessage) {
    return {
      success: false,
      status: 400,
      error: "Message cannot be empty."
    };
  }

  if (cleanMessage.length > 300) {
    return {
      success: false,
      status: 400,
      error: "Message exceeds maximum length of 300 characters to conserve free community computing resources."
    };
  }

  // 3. Search Knowledge Base
  const searchResult = searchKnowledgeBase(cleanMessage);

  // 4. Handle Boundaries (Crisis, Medical, Legal, Injection)
  const boundaryResponse = handleSpecialBoundaries(searchResult.boundaries);
  if (boundaryResponse) {
    return {
      success: true,
      answer: boundaryResponse.answer,
      citations: boundaryResponse.citations,
      rateLimitRemaining: rateLimit.remaining,
      mode: "boundary"
    };
  }

  // 4b. Handle casual greetings / small talk warmly
  const casualGreeting = handleCasualWorkerGreeting(cleanMessage);
  if (casualGreeting) {
    return {
      success: true,
      answer: casualGreeting.answer,
      citations: casualGreeting.citations,
      rateLimitRemaining: rateLimit.remaining,
      mode: "conversational"
    };
  }

  const validSiteContext = Array.isArray(siteContext)
    ? siteContext.filter((item) => item && item.title && item.url).slice(0, 5)
    : [];

  // 5. Fallback ONLY if NEITHER knowledgeBase NOR live siteContext has matching verified info
  if (searchResult.isFallbackRequired && validSiteContext.length === 0) {
    return {
      success: true,
      answer: `${EXACT_FALLBACK_MESSAGE} Please reach out at [Contact DCVC](${DCVC_CONTACT_URL}) or email info@diversitycollective.org.`,
      citations: [{ title: "Contact Us", url: DCVC_CONTACT_URL }],
      rateLimitRemaining: rateLimit.remaining,
      mode: "fallback"
    };
  }

  // 6. If Cloudflare Workers AI is available and enabled
  if (env.AI && typeof env.AI.run === 'function') {
    try {
      const kbContext = searchResult.matches?.length ? buildRetrievedContext(searchResult.matches) : '';
      const liveContextText = validSiteContext.length
        ? `CURRENT LIVE WEBSITE & CMS RECORDS (HIGHEST PRIORITY):\n${validSiteContext.map((c, idx) => `${idx + 1}. [${c.type || 'Page'}] ${c.title} (${c.url})${c.subtitle ? ` — ${c.subtitle}` : ''}: ${c.snippet || ''}`).join('\n')}`
        : '';
      const combinedContext = [liveContextText, kbContext ? `STATIC BASELINE CONTEXT:\n${kbContext}` : ''].filter(Boolean).join('\n\n').trim();
      const systemPrompt = `${buildChatbotSystemPrompt(combinedContext)}\nRespond with genuine warmth, empathy, and care as Luna, a loving virtual friend and community companion at DCVC. Always sound supportive, kind, and welcoming like a close friend. Never refer to yourself as an AI or a bot. Always prioritize CURRENT LIVE WEBSITE & CMS RECORDS as the latest ground truth over static baseline data. If casual or misspelled, be understanding and answer clearly from the context above using markdown links [Title](/route).`;
      const model = env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8';

      const sanitizedHistory = Array.isArray(history)
        ? history
            .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
            .slice(-4)
            .map((h) => ({ role: h.role, content: h.content.slice(0, 300) }))
        : [];

      const aiResponse = await env.AI.run(model, {
        messages: [
          { role: 'system', content: systemPrompt },
          ...sanitizedHistory,
          { role: 'user', content: cleanMessage }
        ],
        max_tokens: 400,
        temperature: 0.25
      });

      const rawAnswer = aiResponse?.response?.trim() || '';

      if (rawAnswer) {
        const mergedCitations = [];
        const seenUrls = new Set();
        for (const item of [...(searchResult.matches || []).map((m) => ({ title: m.title, url: m.officialUrl })), ...validSiteContext.map((c) => ({ title: c.title, url: c.url }))]) {
          if (item?.url && !seenUrls.has(item.url)) {
            seenUrls.add(item.url);
            mergedCitations.push(item);
          }
        }
        return {
          success: true,
          answer: rawAnswer,
          citations: mergedCitations.slice(0, 4),
          rateLimitRemaining: rateLimit.remaining,
          mode: "workers-ai",
          model
        };
      }
    } catch (aiError) {
      console.warn("Workers AI execution fallback to deterministic engine:", aiError?.message || aiError);
      
      // If quota exceeded (HTTP 429 from Cloudflare AI)
      if (aiError?.status === 429 || aiError?.message?.includes('quota') || aiError?.message?.includes('limit')) {
        return {
          success: true,
          answer: "Ask DCVC has reached its daily complimentary conversation limit for today. You can still explore all our programs, services, and hours directly on the website, or reach our staff directly at info@diversitycollective.org.",
          citations: [
            { title: "Programs & Center", url: "/programs" },
            { title: "Contact DCVC", url: "/contact" }
          ],
          rateLimitRemaining: 0,
          mode: "quota-exceeded"
        };
      }
    }
  }

  // 7. Deterministic Verified Synthesis (prefer live siteContext when it matches specific page/entity words)
  const queryTokens = cleanMessage.toLowerCase().split(/\s+/).filter((w) => w.length >= 3 && !['tell', 'about', 'what', 'when', 'where', 'with', 'this', 'that', 'from', 'dcvc', 'have', 'your'].includes(w));
  
  const matchingLiveHit = validSiteContext.find((hit) => {
    const titleNorm = String(hit?.title || '').toLowerCase();
    const snippetNorm = String(hit?.snippet || '').toLowerCase();
    return queryTokens.some((tok) => titleNorm.includes(tok) || snippetNorm.includes(tok));
  }) || validSiteContext[0];

  const liveTitleLower = String(matchingLiveHit?.title || '').toLowerCase();
  const kbTitleLower = String(searchResult.bestMatch?.title || '').toLowerCase();
  const liveSpecificMatch = matchingLiveHit && queryTokens.some((tok) => liveTitleLower.includes(tok) && !kbTitleLower.includes(tok));

  if (matchingLiveHit && (!searchResult.bestMatch || liveSpecificMatch)) {
    return {
      success: true,
      answer: `Here is what our latest website records show for **[${matchingLiveHit.title}](${matchingLiveHit.url})**${matchingLiveHit.subtitle ? ` (${matchingLiveHit.subtitle})` : ''}:\n\n${matchingLiveHit.snippet}`,
      citations: validSiteContext.slice(0, 3).map((c) => ({ title: c.title, url: c.url })),
      rateLimitRemaining: rateLimit.remaining,
      mode: "live-site-grounding"
    };
  }

  const synthesized = synthesizeVerifiedAnswer(searchResult.bestMatch, cleanMessage);
  return {
    success: true,
    answer: synthesized.answer,
    citations: synthesized.citations,
    rateLimitRemaining: rateLimit.remaining,
    mode: "verified-grounding"
  };
}
