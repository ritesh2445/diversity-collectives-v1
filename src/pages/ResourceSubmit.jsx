import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Send, 
  PlusCircle, 
  CheckCircle2, 
  AlertCircle, 
  Building, 
  MapPin, 
  Globe, 
  Phone, 
  Mail,
  ShieldCheck,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { submitInquiry } from '../services/api';
import TurnstileWidget from '../components/TurnstileWidget';
import DynamicSchemaFields, {
  useLiveFormSchema,
  buildInitialValues,
  toggleCheckboxGroupValue,
  validateSchemaFields,
  formatCustomFieldsSummary
} from '../components/DynamicSchemaFields';
import { usePageMeta } from '../utils/seo';

const STANDARD_RESOURCE_FIELDS = [
  'organizationName',
  'category',
  'email',
  'phone',
  'website',
  'city',
  'description',
  'spanishAvailable',
  'freeOrSlidingScale'
];

export default function ResourceSubmit() {
  usePageMeta({
    title: 'Submit an LGBTQ+ Affirming Resource',
    description: 'Recommend an LGBTQ+ friendly healthcare provider, support agency, or non-profit resource for the Ventura County directory.',
    canonicalPath: '/resources/submit'
  });

  const schema = useLiveFormSchema('resource_submit');
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [statusMsg, setStatusMsg] = useState('');
  const [formData, setFormData] = useState(() => ({
    ...buildInitialValues(schema.fields, {
      category: '',
      city: 'Ventura',
      spanishAvailable: false,
      freeOrSlidingScale: false
    }),
    affirmingVerificationConsent: false,
    turnstileToken: ''
  }));

  useEffect(() => {
    setFormData((prev) => ({
      ...buildInitialValues(schema.fields, prev),
      affirmingVerificationConsent: Boolean(prev.affirmingVerificationConsent),
      turnstileToken: prev.turnstileToken || ''
    }));
  }, [schema.fields]);

  const handleFieldChange = (id, val) => {
    setFormData((prev) => ({ ...prev, [id]: val }));
  };

  const handleOptionToggle = (id, optionLabel) => {
    setFormData((prev) => ({
      ...prev,
      [id]: toggleCheckboxGroupValue(prev[id], optionLabel)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'loading') return;

    const validationErr = validateSchemaFields(schema.fields, formData);
    if (validationErr) {
      setStatus('error');
      setStatusMsg(validationErr);
      return;
    }

    if (!formData.affirmingVerificationConsent) {
      setStatus('error');
      setStatusMsg('Please verify that this resource is LGBTQ+ affirming and safe.');
      return;
    }

    const extraFieldsNote = formatCustomFieldsSummary(schema.fields, formData, STANDARD_RESOURCE_FIELDS);

    setStatus('loading');
    setStatusMsg('');
    const res = await submitInquiry({
      type: 'resource',
      name: formData.contactPerson || formData.organizationName,
      email: formData.email,
      phone: formData.phone,
      subject: `Resource Submission: ${formData.organizationName} (${formData.category})`,
      message: [
        `Organization: ${formData.organizationName}`,
        `Category: ${formData.category}`,
        `City: ${formData.city}`,
        formData.address ? `Address: ${formData.address}` : '',
        `Website: ${formData.website}`,
        `Spanish Available: ${formData.spanishAvailable ? 'Yes' : 'No'}`,
        `Sliding Scale / Free: ${formData.freeOrSlidingScale ? 'Yes' : 'No'}`,
        `Description: ${formData.description}`,
        extraFieldsNote
      ].filter(Boolean).join('\n'),
      turnstileToken: formData.turnstileToken
    });

    if (res.success) {
      setStatus('success');
      setStatusMsg('Thank you! Your resource submission has been saved and received. Our community curation team will review and publish it.');
      try {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 }
        });
      } catch {
        // Fallback
      }
    } else {
      setStatus('error');
      setStatusMsg(res.error || res.message || 'Failed to submit resource. Please contact info@diversitycollective.org directly.');
    }
  };

  return (
    <div className="pt-8 md:pt-14 pb-20 bg-transparent text-slate-800">
      <div className="container-clean max-w-3xl">
        
        {/* Navigation Breadcrumb */}
        <Link 
          to="/resources" 
          className="inline-flex items-center gap-2 text-xs font-bold text-purple-700 hover:text-purple-900 mb-8 p-1 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Verified Resources</span>
        </Link>

        {/* Header */}
        <div className="mb-10">
          <span className="glass-pill text-[10px] font-black uppercase tracking-wider text-[#5A1E65] bg-purple-50 border-purple-200 mb-3 block">
            VENTURA COUNTY AFFIRMING NETWORK
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-black text-slate-950 tracking-tight leading-tight">
            {schema?.title || 'Submit a Community Resource or Provider'}
          </h1>
          <p className="font-serif italic text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
            {schema?.description || "Help us expand Ventura County's network of vetted, LGBTQ+ affirming healthcare practitioners, social services, and grassroots programs."}
          </p>
        </div>

        {/* Form Card */}
        <div className="p-6 sm:p-10 rounded-3xl bg-white border-2 border-slate-200 shadow-xl">
          
          <form onSubmit={handleSubmit} className="space-y-6">
              
              {status === 'error' && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{statusMsg}</span>
                </div>
              )}

              {/* Live Admin-Synchronized Resource Form Fields */}
              <DynamicSchemaFields
                formId="resource_submit"
                fields={schema?.fields || []}
                values={formData}
                onChange={handleFieldChange}
                onToggleOption={handleOptionToggle}
              />

              {/* Verification Consent */}
              <label htmlFor="res-affirming-consent" className="flex items-start gap-3 cursor-pointer select-none pt-2">
                <input
                  id="res-affirming-consent"
                  type="checkbox"
                  required
                  checked={Boolean(formData.affirmingVerificationConsent)}
                  onChange={(e) => setFormData({ ...formData, affirmingVerificationConsent: e.target.checked })}
                  className="mt-1 w-4 h-4 text-purple-700 rounded border-slate-300 focus:ring-purple-500 cursor-pointer"
                />
                <span className="text-xs text-slate-600 leading-normal">
                  {schema?.consentText || 'I confirm that this organization/provider maintains an actively affirming, safe, and non-discriminatory environment for all LGBTQIA+ individuals.'}
                </span>
              </label>

              {/* Turnstile Bot Protection */}
              <TurnstileWidget 
                onSuccess={(token) => setFormData(prev => ({ ...prev, turnstileToken: token }))}
                action="resource_submission"
              />

              {/* Inline Success Message near Submit Button (prevents scroll jump) */}
              {status === 'success' && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-5 sm:p-6 rounded-2xl bg-emerald-50 border-2 border-emerald-300 space-y-3 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="font-display text-lg font-black text-emerald-950">Resource Submitted Successfully!</h2>
                      <p className="text-xs sm:text-sm text-emerald-900 font-medium leading-relaxed">
                        {statusMsg}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link to="/resources" className="btn-primary py-2 px-5 text-xs font-bold">
                      View Community Resources
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setStatus('idle');
                        setStatusMsg('');
                      }}
                      className="py-2 px-4 rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Submit Another Resource
                    </button>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full py-4 rounded-full bg-gradient-to-r from-[#5A1E65] to-purple-800 hover:from-purple-900 text-white font-extrabold text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {status === 'loading' ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Submitting Resource for Review...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{schema?.submitLabel && schema.submitLabel !== 'Submit Affirming Resource for Review' ? schema.submitLabel : 'Submit Resource'}</span>
                  </>
                )}
              </button>

            </form>

        </div>

      </div>
    </div>
  );
}

