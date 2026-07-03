import { useState, useCallback, useRef, useEffect } from 'react';
import {
  ArrowLeft, Camera, MapPin, Plus, Trash2, ChevronDown,
  Check, AlertCircle, Navigation, X, Save, Send
} from 'lucide-react';
import type { FormItem, FormQuestion, FormGroup, FormRepeat, DbRecord } from '@/types/form';
import { COLORS } from '@/lib/constants';
import choiceLists from '@/data/choice_lists.json';
import {
  initializeFormData,
  runCalculations, shouldShowItem, parseImageParams, generateInstanceId,
} from '@/lib/formEngine';
import { saveRecord, savePhoto } from '@/lib/db';

interface SurveyFormProps {
  formStructure: FormItem[];
  existingRecord?: DbRecord | null;
  onComplete: () => void;
  onCancel: () => void;
}

// ===== Form Field Components =====

function FormLabel({ label, required, hint }: { label: string; required: boolean; hint: string }) {
  return (
    <div className="mb-1.5">
      <label className="text-sm font-medium" style={{ color: COLORS.textPrimary }}>
        {label}
        {required && <span style={{ color: '#d44' }}> *</span>}
      </label>
      {hint && <p className="text-[11px] mt-0.5" style={{ color: COLORS.textMuted }}>{hint}</p>}
    </div>
  );
}

function TextField({
  value, onChange, placeholder = '', type = 'text',
}: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <input
      type={type}
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full h-10 px-3 rounded-lg text-sm outline-none transition-colors"
      style={{
        backgroundColor: COLORS.bgMoss,
        color: COLORS.textPrimary,
        border: `1px solid ${COLORS.borderSubtle}`,
      }}
      onFocus={e => (e.target.style.borderColor = COLORS.accentOlive)}
      onBlur={e => (e.target.style.borderColor = COLORS.borderSubtle)}
    />
  );
}

function NumberField({
  value, onChange, placeholder = '', integer = false,
}: {
  value: string | number; onChange: (v: string) => void; placeholder?: string; integer?: boolean;
}) {
  return (
    <input
      type="number"
      value={value === '' || value === undefined || value === null ? '' : value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      step={integer ? '1' : '0.01'}
      className="w-full h-10 px-3 rounded-lg text-sm outline-none transition-colors"
      style={{
        backgroundColor: COLORS.bgMoss,
        color: COLORS.textPrimary,
        border: `1px solid ${COLORS.borderSubtle}`,
      }}
      onFocus={e => (e.target.style.borderColor = COLORS.accentOlive)}
      onBlur={e => (e.target.style.borderColor = COLORS.borderSubtle)}
    />
  );
}

function SelectOneField({
  value, onChange, options, placeholder = 'Select...',
}: {
  value: string; onChange: (v: string) => void; options: { name: string; label: string }[]; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handleClick(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);
  const selected = options.find(o => o.name === value);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-full h-10 px-3 rounded-lg text-sm flex items-center justify-between transition-colors"
        style={{
          backgroundColor: COLORS.bgMoss,
          color: value ? COLORS.textPrimary : COLORS.textMuted,
          border: `1px solid ${COLORS.borderSubtle}`,
        }}
      >
        <span>{selected ? selected.label : placeholder}</span>
        <ChevronDown size={16} color={COLORS.textMuted} />
      </button>
      {open && (
        <div
          className="absolute z-50 w-full mt-1 rounded-lg overflow-hidden max-h-56 overflow-y-auto"
          style={{
            backgroundColor: COLORS.bgEarth,
            border: `1px solid ${COLORS.borderMedium}`,
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          }}
        >
          {options.map(opt => (
            <button
              key={opt.name}
              onClick={() => { onChange(opt.name); setOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm transition-colors hover:bg-[#1a2e1a]"
              style={{ color: value === opt.name ? COLORS.accentOlive : COLORS.textSecondary }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SelectMultipleField({
  value, onChange, options,
}: {
  value: string[]; onChange: (v: string[]) => void; options: { name: string; label: string }[];
}) {
  const selected = Array.isArray(value) ? value : [];
  const toggle = (name: string) => {
    if (selected.includes(name)) onChange(selected.filter(s => s !== name));
    else onChange([...selected, name]);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => {
        const isSel = selected.includes(opt.name);
        return (
          <button
            key={opt.name}
            onClick={() => toggle(opt.name)}
            className="px-3 py-1.5 rounded-full text-xs font-medium transition-all"
            style={{
              backgroundColor: isSel ? `${COLORS.accentOlive}25` : COLORS.bgMoss,
              color: isSel ? COLORS.accentOlive : COLORS.textSecondary,
              border: `1px solid ${isSel ? COLORS.accentOlive : COLORS.borderSubtle}`,
            }}
          >
            {isSel && <Check size={10} className="inline mr-1" />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function GeoPointField({
  value, onChange,
}: {
  value: { lat: number; lng: number; alt?: number; acc?: number } | null;
  onChange: (v: { lat: number; lng: number; alt?: number; acc?: number }) => void;
}) {
  const [getting, setGetting] = useState(false);
  const [error, setError] = useState('');

  const getGPS = () => {
    setGetting(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      pos => {
        onChange({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          alt: pos.coords.altitude || undefined,
          acc: pos.coords.accuracy,
        });
        setGetting(false);
      },
      err => {
        setError(err.message);
        setGetting(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  return (
    <div>
      {value ? (
        <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.bgMoss }}>
          <div className="flex items-center gap-2 mb-2">
            <MapPin size={14} color={COLORS.accentOlive} />
            <span className="text-xs font-mono" style={{ color: COLORS.accentOlive }}>GPS Captured</span>
          </div>
          <div className="font-mono text-xs space-y-0.5" style={{ color: COLORS.textSecondary }}>
            <div>Lat: {value.lat.toFixed(6)}</div>
            <div>Lng: {value.lng.toFixed(6)}</div>
            {value.alt && <div>Alt: {value.alt.toFixed(1)}m</div>}
            {value.acc && <div>Acc: {value.acc.toFixed(1)}m</div>}
          </div>
          <button
            onClick={getGPS}
            disabled={getting}
            className="mt-2 text-xs flex items-center gap-1 transition-colors"
            style={{ color: COLORS.accentOlive }}
          >
            <Navigation size={12} />
            {getting ? 'Getting fix...' : 'Update'}
          </button>
        </div>
      ) : (
        <button
          onClick={getGPS}
          disabled={getting}
          className="w-full h-14 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors"
          style={{
            backgroundColor: COLORS.bgMoss,
            color: getting ? COLORS.textMuted : COLORS.accentOlive,
            border: `1px dashed ${COLORS.borderMedium}`,
          }}
        >
          <Navigation size={16} />
          {getting ? 'Getting GPS fix...' : 'Capture GPS Location'}
        </button>
      )}
      {error && <p className="text-xs mt-1" style={{ color: '#d44' }}>{error}</p>}
    </div>
  );
}

function PhotoField({
  value, onChange, fieldName, instanceId, label, params,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  fieldName: string;
  instanceId: string;
  label: string;
  params: string;
}) {
  const [preview, setPreview] = useState<string | null>(value);
  const fileRef = useRef<HTMLInputElement>(null);
  const imgParams = parseImageParams(params);

  useEffect(() => {
    setPreview(value);
  }, [value]);

  const handleFile = async (file: File) => {
    // Resize if needed
    const reader = new FileReader();
    reader.onload = async e => {
      const dataUrl = e.target?.result as string;
      setPreview(dataUrl);
      onChange(dataUrl);
      // Also save to IndexedDB photos table
      await savePhoto(instanceId, fieldName, dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleRemove = () => {
    setPreview(null);
    onChange(null);
  };

  return (
    <div>
      {preview ? (
        <div className="relative rounded-lg overflow-hidden" style={{ backgroundColor: COLORS.bgMoss }}>
          <img src={preview} alt={label} className="w-full h-36 object-cover" />
          <button
            onClick={handleRemove}
            className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'rgba(10,14,10,0.7)' }}
          >
            <X size={14} color={COLORS.textPrimary} />
          </button>
        </div>
      ) : (
        <button
          onClick={() => fileRef.current?.click()}
          className="w-full h-24 rounded-lg flex flex-col items-center justify-center gap-1.5 transition-colors"
          style={{
            backgroundColor: COLORS.bgMoss,
            border: `1px dashed ${COLORS.borderMedium}`,
            color: COLORS.textMuted,
          }}
        >
          <Camera size={20} />
          <span className="text-xs">Tap to take photo</span>
        </button>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleCapture}
        className="hidden"
      />
      {imgParams.maxPixels && (
        <p className="text-[10px] mt-1" style={{ color: COLORS.textMuted }}>
          Max {imgParams.maxPixels}px
        </p>
      )}
    </div>
  );
}

// ===== Main Form Renderer =====

export default function SurveyForm({ formStructure, existingRecord, onComplete, onCancel }: SurveyFormProps) {
  const [formData, setFormData] = useState<Record<string, unknown>>(() => {
    if (existingRecord) return { ...existingRecord.data };
    return initializeFormData(formStructure);
  });
  const [instanceId] = useState(existingRecord?.instanceId || generateInstanceId());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState(0);

  // Re-run calculations whenever data changes
  useEffect(() => {
    setFormData(prev => runCalculations(formStructure, prev));
  }, []); // Run once on mount

  const updateField = useCallback((name: string, value: unknown) => {
    setFormData(prev => {
      const next = { ...prev, [name]: value };
      return runCalculations(formStructure, next);
    });
    setErrors(prev => { const n = { ...prev }; delete n[name]; return n; });
  }, [formStructure]);

  const updateRepeatField = useCallback((repeatName: string, index: number, fieldName: string, value: unknown) => {
    setFormData(prev => {
      const instances = [...(prev[repeatName] as Record<string, unknown>[] || [])];
      if (instances[index]) {
        instances[index] = { ...instances[index], [fieldName]: value };
      }
      const next = { ...prev, [repeatName]: instances };
      return runCalculations(formStructure, next);
    });
  }, [formStructure]);

  const addRepeatInstance = useCallback((repeatName: string, template: FormItem[]) => {
    setFormData(prev => {
      const instances = [...(prev[repeatName] as Record<string, unknown>[] || [])];
      const newInstance: Record<string, unknown> = {};
      function initField(item: FormItem) {
        if (item.kind === 'question') {
          if (item.type === 'integer') newInstance[item.name] = '';
          else if (item.type === 'decimal') newInstance[item.name] = '';
          else if (item.type === 'select_multiple') newInstance[item.name] = [];
          else if (item.type === 'geopoint') newInstance[item.name] = null;
          else if (item.type === 'image') newInstance[item.name] = null;
          else newInstance[item.name] = '';
        } else if (item.kind === 'group') {
          item.items.forEach(initField);
        }
      }
      template.forEach(initField);
      // Set position number
      const calcField = template.find(i => i.kind === 'question' && i.calculation?.includes('position'));
      if (calcField) newInstance[calcField.name] = instances.length + 1;
      instances.push(newInstance);
      return runCalculations(formStructure, { ...prev, [repeatName]: instances });
    });
  }, [formStructure]);

  const removeRepeatInstance = useCallback((repeatName: string, index: number) => {
    setFormData(prev => {
      const instances = [...(prev[repeatName] as Record<string, unknown>[] || [])];
      instances.splice(index, 1);
      // Renumber
      const calcField = Object.keys(instances[0] || {}).find(k => typeof instances[0][k] === 'number');
      if (calcField) {
        instances.forEach((inst, i) => { inst[calcField] = i + 1; });
      }
      return runCalculations(formStructure, { ...prev, [repeatName]: instances });
    });
  }, [formStructure]);

  // Render a single question
  const renderQuestion = (q: FormQuestion, repeatName?: string, repeatIndex?: number) => {
    const isVisible = shouldShowItem(q, formData);
    if (!isVisible) return null;

    // Get value
    let value: unknown;
    if (repeatName !== undefined && repeatIndex !== undefined) {
      const instances = formData[repeatName] as Record<string, unknown>[] || [];
      value = instances[repeatIndex]?.[q.name] ?? '';
    } else {
      value = formData[q.name] ?? '';
    }

    const onChangeField = (v: unknown) => {
      if (repeatName !== undefined && repeatIndex !== undefined) {
        updateRepeatField(repeatName, repeatIndex, q.name, v);
      } else {
        updateField(q.name, v);
      }
    };

    // Calculated / readonly fields
    if (q.calculation && !q.type.includes('select')) {
      return (
        <div key={q.name} className="py-1">
          <FormLabel label={q.label} required={false} hint={q.hint} />
          <div
            className="h-10 px-3 rounded-lg flex items-center text-sm font-mono"
            style={{ backgroundColor: COLORS.bgMoss, color: COLORS.textSecondary }}
          >
            {value === '' || value === undefined || value === null ? '—' : String(value)}
          </div>
        </div>
      );
    }

    // Note fields
    if (q.type === 'note') {
      return (
        <div
          key={q.name}
          className="rounded-lg p-3 text-sm"
          style={{ backgroundColor: `${COLORS.accentGold}10`, border: `1px solid ${COLORS.accentGold}20` }}
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={16} color={COLORS.accentGold} className="shrink-0 mt-0.5" />
            <span style={{ color: COLORS.accentGold }}>{q.label}</span>
          </div>
        </div>
      );
    }

    const options = q.list_name ? (choiceLists as Record<string, { name: string; label: string }[]>)[q.list_name] || [] : [];

    return (
      <div key={`${repeatName || ''}_${repeatIndex ?? ''}_${q.name}`} className="py-1">
        <FormLabel label={q.label} required={q.required} hint={q.hint} />

        {q.type === 'text' && (
          <TextField value={value as string} onChange={onChangeField} />
        )}

        {(q.type === 'integer') && (
          <NumberField value={value as string} onChange={onChangeField} integer />
        )}

        {(q.type === 'decimal') && (
          <NumberField value={value as string} onChange={onChangeField} />
        )}

        {q.type === 'date' && (
          <TextField value={value as string} onChange={onChangeField} type="date" />
        )}

        {q.type === 'start' || q.type === 'end' ? (
          <div className="h-10 px-3 rounded-lg flex items-center text-sm font-mono" style={{ backgroundColor: COLORS.bgMoss, color: COLORS.textSecondary }}>
            {value ? new Date(value as string).toLocaleString() : '—'}
          </div>
        ) : null}

        {q.type === 'today' && (
          <TextField value={value as string} onChange={onChangeField} type="date" />
        )}

        {q.select_type === 'select_one' && (
          <SelectOneField value={value as string} onChange={onChangeField} options={options} />
        )}

        {q.select_type === 'select_multiple' && (
          <SelectMultipleField value={value as string[]} onChange={onChangeField} options={options} />
        )}

        {q.type === 'geopoint' && (
          <GeoPointField value={value as { lat: number; lng: number } | null} onChange={onChangeField} />
        )}

        {q.type === 'image' && (
          <PhotoField
            value={value as string | null}
            onChange={onChangeField}
            fieldName={q.name}
            instanceId={instanceId}
            label={q.label}
            params={q.parameters}
          />
        )}

        {errors[q.name] && (
          <p className="text-xs mt-1" style={{ color: '#d44' }}>{errors[q.name]}</p>
        )}

        {/* "Specify other" conditional text field */}
        {q.list_name?.endsWith('_other') && value === 'other' && (
          <div className="mt-2">
            <TextField
              value={(formData[`${q.name}_specify`] as string) || ''}
              onChange={v => updateField(`${q.name}_specify`, v)}
              placeholder="Please specify..."
            />
          </div>
        )}
      </div>
    );
  };

  // Render a group
  const renderGroup = (g: FormGroup, repeatName?: string, repeatIndex?: number) => {
    const isFieldList = g.appearance === 'field-list';
    return (
      <div key={g.name} className="mb-3">
        {g.label && (
          <h4 className="text-sm font-semibold mb-2" style={{ color: COLORS.textSecondary }}>
            {g.label}
          </h4>
        )}
        <div className={isFieldList ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'space-y-1'}>
          {g.items.map(item => renderItem(item, repeatName, repeatIndex))}
        </div>
      </div>
    );
  };

  // Render a repeat
  const renderRepeat = (r: FormRepeat) => {
    const isVisible = shouldShowItem(r, formData);
    if (!isVisible) return null;

    const instances = (formData[r.name] as Record<string, unknown>[] || []);

    return (
      <div key={r.name} className="mb-4 rounded-xl p-4" style={{ backgroundColor: `${COLORS.bgEarth}`, border: `1px solid ${COLORS.borderSubtle}` }}>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold" style={{ color: COLORS.textPrimary }}>
            {r.label} ({instances.length})
          </h4>
          <button
            onClick={() => addRepeatInstance(r.name, r.items)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
            style={{ backgroundColor: COLORS.bgMoss, color: COLORS.accentOlive }}
          >
            <Plus size={14} />
            Add
          </button>
        </div>

        {instances.length === 0 && (
          <div className="text-center py-6 text-xs" style={{ color: COLORS.textMuted }}>
            No entries yet. Tap "Add" to start.
          </div>
        )}

        <div className="space-y-3">
          {instances.map((_inst, idx) => (
            <div
              key={idx}
              className="rounded-lg p-3"
              style={{ backgroundColor: COLORS.bgMoss, border: `1px solid ${COLORS.borderSubtle}` }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium" style={{ color: COLORS.accentGold }}>
                  #{idx + 1}
                </span>
                <button
                  onClick={() => removeRepeatInstance(r.name, idx)}
                  className="p-1 rounded transition-colors"
                  style={{ color: COLORS.textMuted }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="space-y-1">
                {r.items.map(item => renderItem(item, r.name, idx))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Render any item
  const renderItem = (item: FormItem, repeatName?: string, repeatIndex?: number) => {
    if (item.kind === 'question') return renderQuestion(item, repeatName, repeatIndex);
    if (item.kind === 'group') return renderGroup(item, repeatName, repeatIndex);
    if (item.kind === 'repeat') return renderRepeat(item);
    return null;
  };

  // Organize form into sections for navigation
  const sections: { title: string; items: FormItem[] }[] = [];
  let currentSection: { title: string; items: FormItem[] } = { title: 'Site Information', items: [] };

  formStructure.forEach(item => {
    if (item.kind === 'group' && item.name === 'grp_plot_photos') {
      sections.push(currentSection);
      currentSection = { title: 'Plot Photos', items: [item] };
    } else if (item.kind === 'group' && item.name === 'grp_biomass') {
      sections.push(currentSection);
      currentSection = { title: 'Biomass Inventory', items: [item] };
    } else if (item.kind === 'group' && item.name === 'grp_biodiversity') {
      sections.push(currentSection);
      currentSection = { title: 'Biodiversity', items: [item] };
    } else if (item.kind === 'group' && item.name === 'grp_soil') {
      sections.push(currentSection);
      currentSection = { title: 'Soil Samples', items: [item] };
    } else if (item.kind === 'group' && item.name === 'grp_water') {
      sections.push(currentSection);
      currentSection = { title: 'Water & Hydrology', items: [item] };
    } else if (item.kind === 'group' && item.name === 'grp_socioeconomic') {
      sections.push(currentSection);
      currentSection = { title: 'Socio-Economic', items: [item] };
    } else if (item.kind === 'group' && item.name === 'grp_standards') {
      sections.push(currentSection);
      currentSection = { title: 'Standards & Compliance', items: [item] };
    } else {
      currentSection.items.push(item);
    }
  });
  sections.push(currentSection);

  // Module checks for all 5 modules
  const moduleBiomass = formData.module_biomass === 'yes';
  const moduleBiodiversity = formData.module_biodiversity === 'yes';
  const moduleSoil = formData.module_soil === 'yes';
  const moduleWater = formData.module_water === 'yes';
  const moduleSocio = formData.module_socioeconomic === 'yes';

  const handleSave = async (status: 'draft' | 'submitted') => {
    setSaving(true);
    try {
      const recordData: Record<string, unknown> = {
        instanceId,
        formId: 'ec_carbon_bio_2024_v2',
        status,
        data: formData,
        photos: [],
        createdAt: existingRecord?.createdAt || Date.now(),
        updatedAt: Date.now(),
        deviceId: (formData.device_id as string) || 'unknown',
        enumerator: (formData.enumerator as string) || 'Unknown',
      };
      if (status === 'submitted') {
        recordData.submittedAt = Date.now();
      }

      // Save to IndexedDB first (offline-first)
      await saveRecord(recordData as unknown as DbRecord);

      // If submitted and online, try to push to API immediately
      if (status === 'submitted') {
        try {
          const { isOnline: checkOnline } = await import('@/lib/sync');
          const { isAuthenticated } = await import('@/lib/api');
          const { submitSurvey } = await import('@/lib/api');

          if (checkOnline() && isAuthenticated()) {
            await submitSurvey({
              instance_id: instanceId,
              form_id: 'ec_carbon_bio_2024_v2',
              status: 'submitted',
              data: formData as Record<string, unknown>,
              device_id: (formData.device_id as string) || 'unknown',
              enumerator: (formData.enumerator as string) || 'Unknown',
              created_at: recordData.createdAt as number,
              submitted_at: (recordData.submittedAt as number | null) ?? null,
            });
          }
        } catch (apiErr) {
          // API push failed - data is safely in IndexedDB, will retry via sync engine
          console.warn('API push failed, queued for later sync:', apiErr);
        }
      }

      onComplete();
    } catch (e) {
      console.error('Save error:', e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: COLORS.bgVoid }}>
      {/* Form Header */}
      <div
        className="shrink-0 flex items-center justify-between px-4 py-3"
        style={{ backgroundColor: COLORS.bgEarth, borderBottom: `1px solid ${COLORS.borderSubtle}` }}
      >
        <div className="flex items-center gap-3">
          <button onClick={onCancel} className="p-1.5 rounded-lg transition-colors" style={{ color: COLORS.textSecondary }}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-sm font-semibold" style={{ color: COLORS.textPrimary }}>
              {sections[activeSection]?.title || 'Survey'}
            </h2>
            <p className="text-[11px]" style={{ color: COLORS.textMuted }}>
              Step {activeSection + 1} of {sections.length}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {activeSection > 0 && (
            <button
              onClick={() => setActiveSection(s => s - 1)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              style={{ backgroundColor: COLORS.bgMoss, color: COLORS.textSecondary }}
            >
              Prev
            </button>
          )}
          {activeSection < sections.length - 1 && (
            <button
              onClick={() => setActiveSection(s => s + 1)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              style={{ backgroundColor: COLORS.accentOlive, color: COLORS.bgVoid }}
            >
              Next
            </button>
          )}
        </div>
      </div>

      {/* Section Progress */}
      <div className="shrink-0 flex px-4 py-2 gap-1 overflow-x-auto" style={{ backgroundColor: COLORS.bgEarth }}>
        {sections.map((sec, i) => (
          <button
            key={i}
            onClick={() => setActiveSection(i)}
            className="px-2.5 py-1 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors"
            style={{
              backgroundColor: i === activeSection ? COLORS.bgMoss : 'transparent',
              color: i === activeSection ? COLORS.accentOlive : COLORS.textMuted,
              border: `1px solid ${i === activeSection ? COLORS.borderMedium : 'transparent'}`,
            }}
          >
            {sec.title}
          </button>
        ))}
      </div>

      {/* Form Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 pb-24 space-y-4">
        {/* Module Selection */}
        {sections[activeSection]?.items.map(item => renderItem(item))}

        {/* Module Warning */}
        {activeSection === 0 && !moduleBiomass && !moduleBiodiversity && !moduleSoil && !moduleWater && !moduleSocio && (
          <div className="rounded-lg p-3 text-sm flex items-center gap-2" style={{ backgroundColor: 'rgba(221,68,68,0.1)', border: '1px solid rgba(221,68,68,0.2)', color: '#d44' }}>
            <AlertCircle size={16} />
            Please select at least one data collection module.
          </div>
        )}

        {/* Final Summary */}
        {activeSection === sections.length - 1 && (
          <div className="rounded-xl p-4" style={{ backgroundColor: COLORS.bgMoss }}>
            <h4 className="text-sm font-semibold mb-3" style={{ color: COLORS.textPrimary }}>Collection Summary</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div style={{ color: COLORS.textSecondary }}>
                Province: <span style={{ color: COLORS.textPrimary }}>{(formData.province as string) || '—'}</span>
              </div>
              <div style={{ color: COLORS.textSecondary }}>
                Plot: <span style={{ color: COLORS.textPrimary }}>{(formData.plot_id as string) || '—'}</span>
              </div>
              <div style={{ color: COLORS.textSecondary }}>
                Biomass: <span style={{ color: moduleBiomass ? COLORS.accentOlive : COLORS.textMuted }}>{moduleBiomass ? 'Yes' : 'No'}</span>
              </div>
              <div style={{ color: COLORS.textSecondary }}>
                Biodiversity: <span style={{ color: moduleBiodiversity ? COLORS.accentOlive : COLORS.textMuted }}>{moduleBiodiversity ? 'Yes' : 'No'}</span>
              </div>
              <div style={{ color: COLORS.textSecondary }}>
                Soil: <span style={{ color: moduleSoil ? COLORS.accentOlive : COLORS.textMuted }}>{moduleSoil ? 'Yes' : 'No'}</span>
              </div>
              <div style={{ color: COLORS.textSecondary }}>
                Water: <span style={{ color: moduleWater ? '#5B9BD5' : COLORS.textMuted }}>{moduleWater ? 'Yes' : 'No'}</span>
              </div>
              <div style={{ color: COLORS.textSecondary }}>
                Socio-Econ: <span style={{ color: moduleSocio ? '#B088C4' : COLORS.textMuted }}>{moduleSocio ? 'Yes' : 'No'}</span>
              </div>
              <div style={{ color: COLORS.textSecondary }}>
                Site: <span style={{ color: COLORS.textPrimary }}>{(formData.site_name as string) || '—'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Actions */}
      <div
        className="shrink-0 flex items-center gap-2 px-4 py-3"
        style={{
          backgroundColor: COLORS.bgEarth,
          borderTop: `1px solid ${COLORS.borderSubtle}`,
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        }}
      >
        <button
          onClick={() => handleSave('draft')}
          disabled={saving}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-colors"
          style={{
            backgroundColor: COLORS.bgMoss,
            color: COLORS.textSecondary,
            border: `1px solid ${COLORS.borderMedium}`,
          }}
        >
          <Save size={16} />
          Save Draft
        </button>
        <button
          onClick={() => handleSave('submitted')}
          disabled={saving}
          className="flex-[2] flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-colors"
          style={{
            backgroundColor: COLORS.accentOlive,
            color: COLORS.bgVoid,
            opacity: saving ? 0.6 : 1,
          }}
        >
          <Send size={16} />
          {saving ? 'Saving...' : 'Submit Survey'}
        </button>
      </div>
    </div>
  );
}
