import { useEffect, useState, useCallback } from 'react';
import api from './api';
import { asArray, errMsg } from './utils';

// Loads a list from the API. Keeps showing the old data while reloading.
function useList(path) {
  const [state, setState] = useState({ list: [], loading: true, error: '' });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let off = false;
    api.get(path)
      .then(r => { if (!off) setState({ list: asArray(r.data), loading: false, error: '' }); })
      .catch(e => { if (!off) setState(s => ({ list: s.list, loading: false, error: errMsg(e, 'Could not load data') })); });
    return () => { off = true; };
  }, [path, tick]);
  const reload = useCallback(() => setTick(t => t + 1), []);
  return { ...state, reload };
}

export const useAppointments = () => useList('/appointments');
export const useDoctors = () => useList('/doctors');
export const useInvoices = () => useList('/invoices');
export const useUsers = () => useList('/users');
