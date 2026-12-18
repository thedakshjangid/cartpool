import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { Button, Card, Notice, Spinner, StatusBadge } from '../components/ui';
import { Countdown } from '../components/Countdown';
import { Money } from '../components/Money';

export function JoinPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.previewInvite(code)
      .then((p) => !cancelled && setPreview({ ...p, receivedAt: Date.now() }))
      .catch((err) => !cancelled && setError(err));
    return () => {
      cancelled = true;
    };
  }, [code]);

  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      const cart = await api.joinInvite(code);
      navigate(`/carts/${cart.id}`, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  if (!preview && !error) return <Spinner label="Opening invite" />;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      {error && (
        <Notice title="This invite can’t be used" action={<Link to="/" className="font-semibold underline">Hostel board</Link>}>
          {error.message}
        </Notice>
      )}
      {preview && (
        <Card>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm text-slate-500">{preview.hostName} invited you to</p>
              <h1 className="text-2xl font-bold">{preview.title}</h1>
              <p className="text-slate-600">Pickup at {preview.pickup}</p>
            </div>
            <StatusBadge status={preview.status} />
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
            <div><dt className="text-slate-500">Members</dt><dd className="font-semibold">{preview.participantCount}</dd></div>
            <div><dt className="text-slate-500">Time left</dt><dd>{preview.status === 'open' ? <Countdown deadline={preview.deadline} serverNow={preview.serverNow} receivedAt={preview.receivedAt} /> : '—'}</dd></div>
            <div><dt className="text-slate-500">To free delivery</dt><dd className="font-semibold">{preview.remainingPaise > 0 ? <Money paise={preview.remainingPaise} /> : 'Unlocked'}</dd></div>
          </dl>
          <Button className="mt-5 w-full" onClick={join} busy={busy}>
            {preview.isHost ? 'Open your cart' : preview.status === 'open' ? 'Join this cart' : 'Open cart'}
          </Button>
          {preview.status !== 'open' && !preview.isHost && (
            <p className="mt-2 text-sm text-slate-600">This cart is closed to new shoppers. Existing members can still open it.</p>
          )}
        </Card>
      )}
    </div>
  );
}
