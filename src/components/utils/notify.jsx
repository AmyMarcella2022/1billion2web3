import React from 'react';
import { toast } from 'react-toastify';
import { BsCheckLg, BsXLg, BsInfoLg, BsExclamationLg } from 'react-icons/bs';

/* One notification system for the whole app: react-toastify, styled in index.css (.Toastify__*).
   - notify.success / error / info / warning (title, description?)
   - showFromContext(): bridge for the older setToastContent/Variant/Open calls, which also turns raw
     technical messages (e.g. Firebase auth codes) into friendly wording. */

export const ToastBody = ({ title, desc }) => (
  <div className='app-toast-text'>
    <div className='app-toast-title'>{title}</div>
    {desc ? <div className='app-toast-desc'>{desc}</div> : null}
  </div>
);

export const ToastIcon = ({ type, isLoading }) => {
  if (isLoading) return <span className='app-toast-spinner' aria-hidden='true' />;
  if (type === 'success') return <BsCheckLg />;
  if (type === 'error') return <BsXLg />;
  if (type === 'warning') return <BsExclamationLg />;
  return <BsInfoLg />;
};

const show = (type) => (title, desc, opts = {}) => {
  const id = opts.toastId || `${type}:${title}`;
  const content = <ToastBody title={title} desc={desc} />;
  if (toast.isActive(id)) {
    // same message again (e.g. tapping a wrong answer twice): refresh it and restart its timer
    toast.update(id, { render: content, type, updateId: Date.now() });
    return id;
  }
  return toast[type](content, { ...opts, toastId: id });
};

export const notify = {
  success: show('success'),
  error: show('error'),
  info: show('info'),
  warning: show('warning'),
};

/* ---------- friendlier wording ---------- */
const BAD_LOGIN = ['Couldn’t log you in', 'Your email or password is incorrect. Please check and try again.'];
const AUTH = {
  'auth/invalid-credential': BAD_LOGIN,
  'auth/wrong-password': BAD_LOGIN,
  'auth/user-not-found': ['Account not found', 'No account uses that email. Check the spelling or register first.'],
  'auth/invalid-email': ['Check your email', 'That email address doesn’t look right.'],
  'auth/email-already-in-use': ['Email already registered', 'Try logging in instead.'],
  'auth/weak-password': ['Password too short', 'Please use at least 6 characters.'],
  'auth/too-many-requests': ['Too many attempts', 'Please wait a few minutes, then try again.'],
  'auth/network-request-failed': ['No internet connection', 'Check your connection and try again.'],
  'auth/user-disabled': ['Account disabled', 'Please contact the team for help.'],
};
const COPY = {
  'Incorrect option. Try again': ['Not quite', 'That isn’t the right answer — give it another go.'],
  'Please select a valid option.': ['Choose an answer', 'Pick one of the options before moving on.'],
  'Server error. Try again later.': ['Something went wrong', 'We couldn’t reach the server. Please try again shortly.'],
  'Please complete the previous modules first.': ['Module locked', 'Finish the previous modules first to unlock this one.'],
  'Please watch the module video before taking the quiz.': ['Watch the Quest first', 'Open “Take Quest” for this module, then come back for the quiz.'],
  'Email/Password incorrect': BAD_LOGIN,
  'Please enter a password with at least six characters.': ['Password too short', 'Please use at least 6 characters.'],
};

export const describeMessage = (raw, type) => {
  const msg = String(raw == null ? '' : raw).trim();
  const code = /auth\/[a-z-]+/.exec(msg);
  if (code && AUTH[code[0]]) return { title: AUTH[code[0]][0], desc: AUTH[code[0]][1] };
  if (COPY[msg]) return { title: COPY[msg][0], desc: COPY[msg][1] };
  if (/mint queue/i.test(msg)) {
    return { title: 'Minting started 🎉', desc: 'Your module NFTs and certificate are on their way to your wallet. This can take a few minutes.' };
  }
  const clean = msg.replace(/^(Firebase)?Error:?\s*/i, '').replace(/^Firebase:\s*/i, '');
  if (type === 'error' && (clean.length > 60 || /firebase|functions\//i.test(clean))) {
    return { title: 'Something went wrong', desc: clean };
  }
  return { title: clean || 'Done', desc: null };
};

const TYPE = { 'alert-error': 'error', 'alert-success': 'success', 'alert-warning': 'warning', 'alert-info': 'info' };
const REQ_ID = 'request-progress';

export const showFromContext = (content, variant) => {
  const type = TYPE[variant] || 'info';
  const msg = String(content == null ? '' : content);

  // "Initialising Request.." → one loading toast that is then turned into the success/error result
  if (/^Initialising Request/i.test(msg)) {
    toast.loading(<ToastBody title='Sending your request…' desc='This can take a few seconds.' />, { toastId: REQ_ID });
    return;
  }
  const { title, desc } = describeMessage(msg, type);
  if (toast.isActive(REQ_ID)) {
    toast.update(REQ_ID, {
      render: <ToastBody title={title} desc={desc} />,
      type,
      isLoading: false,
      autoClose: 6000,
      closeOnClick: true,
      draggable: true,
      closeButton: true,
      updateId: Date.now(),
    });
    return;
  }
  notify[type](title, desc);
};
