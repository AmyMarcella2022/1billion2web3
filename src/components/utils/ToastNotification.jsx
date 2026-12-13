import { useContext, useEffect } from 'react';
import { AppContext } from '../../context/AppContext';
import { showFromContext } from './notify';

// Bridge: the app's older setToastContent/Variant/Open calls are rendered by the single
// react-toastify system (see AppToastContainer) so every notification looks and behaves the same.
const ToastNotification = () => {
  const { toastOpen, toastContent, toastVariant, setToastOpen } = useContext(AppContext);

  useEffect(() => {
    if (!toastOpen) return;
    showFromContext(toastContent, toastVariant);
    setToastOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toastOpen]);

  return null;
};

export default ToastNotification;
