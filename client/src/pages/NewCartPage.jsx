import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { fieldErrors } from '../api/errors';
import { Button, Card, Field, Notice } from '../components/ui';

const DURATIONS = [5, 10, 15, 20, 30, 45, 60];

export function NewCartPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', pickup: '', durationMinutes: 15 });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const fields = fieldErrors(error);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const cart = await api.createCart({ title: form.title.trim(), pickup: form.pickup.trim(), durationMinutes: form.durationMinutes });
      navigate(`/carts/${cart.id}`, { state: { created: true } });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <Link to="/" className="text-sm font-medium text-brand-700">← Hostel board</Link>
      <h1 className="mt-2 mb-4 text-2xl font-bold">Start a cart</h1>
      <Card>
        <form onSubmit={submit} className="space-y-4" noValidate>
          {error && !Object.keys(fields).length && <Notice>{error.message}</Notice>}
          <Field id="title" label="Title" placeholder="Evening snacks" maxLength={60} value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} error={fields.title} />
          <Field id="pickup" label="Pickup point" placeholder="Hostel A reception" maxLength={60} value={form.pickup}
            onChange={(e) => setForm({ ...form, pickup: e.target.value })} error={fields.pickup}
            hint="Everyone collects their items here." />
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Open for</legend>
            <div className="flex flex-wrap gap-2">
              {DURATIONS.map((m) => (
                <label key={m} className={`cursor-pointer rounded-xl px-3 py-2 text-sm font-medium ring-1 ${form.durationMinutes === m ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-300'}`}>
                  <input type="radio" name="duration" value={m} className="sr-only" checked={form.durationMinutes === m}
                    onChange={() => setForm({ ...form, durationMinutes: m })} />
                  {m} min
                </label>
              ))}
            </div>
            {fields.durationMinutes && <p className="mt-1 text-sm text-rose-700">{fields.durationMinutes}</p>}
          </fieldset>
          <Button type="submit" className="w-full" busy={busy}>Create cart and get invite link</Button>
        </form>
      </Card>
    </div>
  );
}
