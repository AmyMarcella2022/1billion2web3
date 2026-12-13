import React from 'react';
import { ToastContainer, Slide } from 'react-toastify';
import { useTheme } from '../../theme';
import { ToastIcon } from './notify';

// Top-centre on every screen size: full-width card on phones (below the notch), compact card on desktop.
const AppToastContainer = () => {
  const [theme] = useTheme();
  return (
    <ToastContainer
      position='top-center'
      autoClose={4000}
      limit={3}
      newestOnTop
      closeOnClick
      pauseOnHover
      pauseOnFocusLoss={false}
      draggable
      draggablePercent={35}
      theme={theme}
      transition={Slide}
      icon={(props) => <ToastIcon {...props} />}
    />
  );
};

export default AppToastContainer;
