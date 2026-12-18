import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';

/**
 * Serialises quantity edits per product, as the contract asks.
 * Clicking "+" three times quickly sends at most one request at a time for
 * that product, always with the latest absolute quantity, so the last value
 * the shopper chose wins. Different products can save in parallel.
 */
export function useItemEditor(cartId, { onCart, onError }) {
  const [pending, setPending] = useState({}); // productId -> desired qty shown while saving
  const desired = useRef({});
  const inFlight = useRef(new Set());
  const sendRef = useRef(null);

  const send = useCallback(async (productId) => {
    inFlight.current.add(productId);
    const qty = desired.current[productId];
    try {
      const cart = await api.setItem(cartId, productId, qty);
      onCart(cart);
    } catch (err) {
      delete desired.current[productId];
      inFlight.current.delete(productId);
      setPending((p) => {
        const next = { ...p };
        delete next[productId];
        return next;
      });
      onError(err);
      return;
    }
    if (desired.current[productId] !== qty) {
      sendRef.current(productId); // the shopper changed it again while we were saving
      return;
    }
    delete desired.current[productId];
    inFlight.current.delete(productId);
    setPending((p) => {
      const next = { ...p };
      delete next[productId];
      return next;
    });
  }, [cartId, onCart, onError]);

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const setQty = useCallback((productId, qty) => {
    const clamped = Math.max(0, Math.min(10, qty));
    desired.current[productId] = clamped;
    setPending((p) => ({ ...p, [productId]: clamped }));
    if (!inFlight.current.has(productId)) sendRef.current(productId);
  }, []);

  return { pending, setQty, saving: Object.keys(pending).length > 0 };
}
