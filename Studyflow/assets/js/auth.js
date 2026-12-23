import {
  isSupabaseConfigured,
  getSupabaseClient,
  redirectIfAuthenticated,
  ensureStudentProfile
} from './supabaseClient.js';
import { initTheme, showToast, renderSetupScreen } from './ui.js';

initTheme();

const page = document.body.dataset.authPage;

async function initAuthPage() {
  const container = document.getElementById('auth-container');

  if (!isSupabaseConfigured()) {
    if (container) renderSetupScreen(container);
    return;
  }

  if (page === 'login' || page === 'signup') {
    const redirected = await redirectIfAuthenticated();
    if (redirected) return;
  }

  if (page === 'login') setupLoginForm();
  if (page === 'signup') setupSignupForm();
  if (page === 'forgot') setupForgotPasswordPage();
}

function setAlert(el, message, type = 'danger') {
  if (!el) return;
  if (!message) {
    el.classList.add('hidden');
    el.textContent = '';
    return;
  }
  el.className = `alert alert-${type}`;
  el.textContent = message;
  el.classList.remove('hidden');
}

function setupLoginForm() {
  const form = document.getElementById('login-form');
  const alertBox = document.getElementById('auth-alert');
  const submitBtn = document.getElementById('login-submit');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(alertBox, '');

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      setAlert(alertBox, 'Please enter both your email address and password.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      if (data?.user) {
        await ensureStudentProfile(supabase, data.user);
      }

      showToast('Welcome back to StudyFlow!', 'success');
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      const safeNext = next && /^[a-zA-Z0-9_-]+\.html$/.test(next) ? next : 'dashboard.html';
      window.location.replace(safeNext);
    } catch (err) {
      setAlert(alertBox, err.message || 'Unable to sign in. Please check your credentials.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });
}

function setupSignupForm() {
  const form = document.getElementById('signup-form');
  const alertBox = document.getElementById('auth-alert');
  const submitBtn = document.getElementById('signup-submit');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(alertBox, '');

    const fullName = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;
    const college = document.getElementById('signup-college').value.trim();
    const course = document.getElementById('signup-course').value.trim();
    const branch = document.getElementById('signup-branch').value.trim();
    const semester = document.getElementById('signup-semester').value.trim();

    if (!fullName || !email || !password || !college || !course || !branch || !semester) {
      setAlert(alertBox, 'Please fill in all required student profile fields.');
      return;
    }
    if (password.length < 6) {
      setAlert(alertBox, 'Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setAlert(alertBox, 'Passwords do not match.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: new URL('login.html', window.location.href).href,
          data: {
            full_name: fullName,
            college,
            course,
            branch,
            semester
          }
        }
      });

      if (error) throw error;

      // If Supabase returned an active session immediately (email confirm disabled),
      // ensure profile row is created/updated and enter dashboard.
      if (data?.session && data?.user) {
        await ensureStudentProfile(supabase, data.user);
        showToast('Account created successfully!', 'success');
        window.location.replace('dashboard.html');
        return;
      }

      // If email confirmation is enabled in Supabase Auth settings
      setAlert(
        alertBox,
        'Account created! Please check your email inbox to verify your address before logging in.',
        'success'
      );
      form.reset();
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Student Account';
    } catch (err) {
      setAlert(alertBox, err.message || 'Could not create account. Please try again.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Student Account';
    }
  });
}

async function setupForgotPasswordPage() {
  const supabase = getSupabaseClient();
  const requestSection = document.getElementById('request-reset-section');
  const updateSection = document.getElementById('update-password-section');
  const alertBox = document.getElementById('auth-alert');

  const showRecoveryMode = () => {
    requestSection?.classList.add('hidden');
    updateSection?.classList.remove('hidden');
  };

  // Detect Supabase password recovery redirect
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
      showRecoveryMode();
    }
  });

  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  if (hashParams.get('type') === 'recovery') {
    showRecoveryMode();
  }

  const requestForm = document.getElementById('forgot-form');
  const requestBtn = document.getElementById('forgot-submit');

  requestForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(alertBox, '');

    const email = document.getElementById('forgot-email').value.trim();
    if (!email) {
      setAlert(alertBox, 'Please enter your registered email address.');
      return;
    }

    requestBtn.disabled = true;
    requestBtn.textContent = 'Sending link...';

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: new URL('forgot-password.html', window.location.href).href
      });
      if (error) throw error;

      setAlert(
        alertBox,
        'Password reset email sent! Check your inbox and open the reset link to set a new password.',
        'success'
      );
      requestForm.reset();
    } catch (err) {
      setAlert(alertBox, err.message || 'Failed to send password reset email.');
    } finally {
      requestBtn.disabled = false;
      requestBtn.textContent = 'Send Reset Link';
    }
  });

  const updateForm = document.getElementById('reset-password-form');
  const updateBtn = document.getElementById('reset-submit');

  updateForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(alertBox, '');

    const password = document.getElementById('new-password').value;
    const confirm = document.getElementById('confirm-new-password').value;

    if (password.length < 6) {
      setAlert(alertBox, 'New password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setAlert(alertBox, 'Passwords do not match.');
      return;
    }

    updateBtn.disabled = true;
    updateBtn.textContent = 'Updating password...';

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      showToast('Password updated! Redirecting to dashboard...', 'success');
      setTimeout(() => window.location.replace('dashboard.html'), 900);
    } catch (err) {
      setAlert(alertBox, err.message || 'Could not update password. Your reset link may have expired.');
      updateBtn.disabled = false;
      updateBtn.textContent = 'Update Password';
    }
  });
}

initAuthPage();
