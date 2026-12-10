import { useState } from 'react';
import { Pencil, Trash2, MessageSquareText, Star, Sparkles } from 'lucide-react';
import Screen from '../../components/Screen';
import BottomSheet from '../../components/BottomSheet';
import ConfirmSheet from '../../components/ConfirmSheet';
import { Async, Button, Chips, Field, Stars, Pill, EmptyState, Banner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { listSuggestions, createSuggestion, updateSuggestion, deleteSuggestion, seedDefaults } from '../../api/suggestionApi';
import { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const MAX = 500;

export default function Suggestions() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => listSuggestions());
  const [tab, setTab] = useState('all');
  const [editor, setEditor] = useState(null); // null | {} (new) | suggestion
  const [removing, setRemoving] = useState(null);
  const [seeding, setSeeding] = useState(null); // null | 'seed' | 'force'
  const [busyId, setBusyId] = useState(null);

  const all = data?.suggestions || [];
  const count = (r) => all.filter((s) => s.rating === r).length;
  const list = tab === 'all' ? all : all.filter((s) => s.rating === tab);

  const options = [
    { value: 'all', label: `All (${all.length})` },
    ...[5, 4, 3, 2, 1].map((r) => ({ value: r, label: `${r}★ (${count(r)})` })),
  ];

  const toggle = async (s) => {
    setBusyId(s._id);
    try {
      await updateSuggestion(s._id, { isActive: !s.isActive });
      toast.success(s.isActive ? 'Hidden from customers' : 'Visible to customers');
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Screen title="Review suggestions" subtitle="What customers can choose from, per star rating">
        <Chips options={options} value={tab} onChange={setTab} />
        <Async data={data} loading={loading} error={error} onRetry={reload} rows={4}>
          {all.length === 0 ? (
            <EmptyState
              icon={MessageSquareText}
              title="No suggestions yet"
              text="Customers need suggestions to pick from. Start with the defaults and edit them."
              action={<Button icon={Sparkles} onClick={() => setSeeding('seed')}>Load default suggestions</Button>}
            />
          ) : list.length === 0 ? (
            <EmptyState icon={Star} title={`No ${tab}-star suggestions`} text="Add one so customers who give this rating have something to choose." action={<Button onClick={() => setEditor({ rating: tab })}>Add suggestion</Button>} />
          ) : (
            <div className="stack">
              {list.map((s) => (
                <article key={s._id} className={`card pad sug ${s.isActive ? '' : 'dim'}`}>
                  <div className="row-line">
                    <Stars value={s.rating} size={15} />
                    {!s.isActive && <Pill tone="off">Hidden</Pill>}
                  </div>
                  <p className="sug-text">{s.text}</p>
                  <div className="sug-actions">
                    <button type="button" className="switch" role="switch" aria-checked={s.isActive} aria-label={s.isActive ? 'Hide suggestion' : 'Show suggestion'} disabled={busyId === s._id} onClick={() => toggle(s)}><span /></button>
                    <span className="muted small grow">{s.isActive ? 'Visible' : 'Hidden'}</span>
                    <button type="button" className="mini-btn" onClick={() => setEditor(s)}><Pencil size={15} />Edit</button>
                    <button type="button" className="mini-btn danger" onClick={() => setRemoving(s)}><Trash2 size={15} />Delete</button>
                  </div>
                </article>
              ))}
            </div>
          )}
          {all.length > 0 && (
            <button type="button" className="link-btn center-btn" onClick={() => setSeeding('force')}>Replace everything with default suggestions</button>
          )}
        </Async>
        <div className="form-actions">
          <Button size="lg" block onClick={() => setEditor({ rating: typeof tab === 'number' ? tab : 5 })}>Add new suggestion</Button>
        </div>
      </Screen>

      <SuggestionEditor
        key={editor?._id || (editor ? `new-${editor.rating}` : 'closed')}
        suggestion={editor}
        onClose={() => setEditor(null)}
        onSaved={() => { setEditor(null); reload(); }}
      />

      <ConfirmSheet
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Delete suggestion?"
        message="Customers will no longer see this suggestion. Past reviews that used it keep their text."
        confirmLabel="Delete"
        danger
        onConfirm={async () => {
          await deleteSuggestion(removing._id);
          toast.success('Suggestion deleted');
          reload();
        }}
      />
      <ConfirmSheet
        open={!!seeding}
        onClose={() => setSeeding(null)}
        title={seeding === 'force' ? 'Replace all suggestions?' : 'Load default suggestions?'}
        message={seeding === 'force' ? 'Every current suggestion is deleted and replaced by the default set. This cannot be undone.' : 'Adds the default suggestions for every star rating.'}
        confirmLabel={seeding === 'force' ? 'Replace all' : 'Load defaults'}
        danger={seeding === 'force'}
        onConfirm={async () => {
          await seedDefaults(seeding === 'force');
          toast.success('Default suggestions loaded');
          reload();
        }}
      />
    </>
  );
}

function SuggestionEditor({ suggestion, onClose, onSaved }) {
  const isEdit = !!suggestion?._id;
  const [rating, setRating] = useState(suggestion?.rating || 5);
  const [text, setText] = useState(suggestion?.text || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const t = text.trim();
    if (!t) return setError('Write the suggestion text');
    if (t.length > MAX) return setError(`Keep it under ${MAX} characters`);
    setBusy(true);
    setError('');
    try {
      if (isEdit) await updateSuggestion(suggestion._id, { rating, text: t });
      else await createSuggestion({ rating, text: t });
      onSaved();
    } catch (e) {
      setError(errMsg(e));
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={!!suggestion}
      onClose={onClose}
      title={isEdit ? 'Edit suggestion' : 'New suggestion'}
      footer={<Button block size="lg" loading={busy} onClick={save}>{isEdit ? 'Save changes' : 'Add suggestion'}</Button>}
    >
      {error && <Banner tone="err">{error}</Banner>}
      <div className="field">
        <span className="field-label">Star rating</span>
        <div className="rating-pick" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} className={rating === n ? 'on' : ''} onClick={() => setRating(n)}>
              {n}<Star size={14} fill="currentColor" />
            </button>
          ))}
        </div>
      </div>
      <Field
        label="Suggestion text"
        textarea
        rows={5}
        value={text}
        maxLength={MAX}
        onChange={(e) => setText(e.target.value)}
        hint={`${text.length}/${MAX}. Use {{employeeName}} to insert the name of the employee whose QR was scanned.`}
      />
    </BottomSheet>
  );
}
