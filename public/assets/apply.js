'use strict';

(() => {
  const form = document.getElementById('applyForm');
  if (!form) return;

  const submitBtn = document.getElementById('submitBtn');
  const message = document.getElementById('formMessage');
  const successCard = document.getElementById('successCard');
  const successRef = document.getElementById('successRef');
  const pageHead = document.querySelector('.page-head');

  function clearErrors() {
    form.querySelectorAll('.field.invalid').forEach((field) => {
      field.classList.remove('invalid');
    });
    form.querySelectorAll('[data-error-for]').forEach((node) => {
      node.textContent = '';
    });
    message.textContent = '';
    message.className = 'form-message';
  }

  function showMessage(text, type) {
    message.textContent = text;
    message.className = `form-message visible ${type || 'error'}`;
  }

  function showFieldErrors(fields) {
    let firstInput = null;
    for (const [name, errorText] of Object.entries(fields)) {
      const errorNode = form.querySelector(`[data-error-for="${name}"]`);
      if (errorNode) errorNode.textContent = errorText;

      const input = form.elements.namedItem(name);
      if (input && typeof input.focus === 'function') {
        const field = input.closest('.field');
        if (field) field.classList.add('invalid');
        if (!firstInput) firstInput = input;
      }
    }
    if (firstInput) {
      firstInput.focus();
      firstInput.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();

    const data = new FormData(form);
    const rawListeners = data.get('monthlyListeners');
    const payload = {
      artistName: data.get('artistName'),
      email: data.get('email'),
      phone: data.get('phone'),
      city: data.get('city'),
      genre: data.get('genre'),
      spotifyUrl: data.get('spotifyUrl'),
      monthlyListeners: rawListeners === '' ? null : Number(rawListeners),
      socials: data.get('socials'),
      bio: data.get('bio'),
      consent: data.get('consent') === 'on',
      website: data.get('website')
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';

    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(payload)
      });

      let result = {};
      try {
        result = await response.json();
      } catch {
        // keep an empty result and fall back to a generic message
      }

      if (!response.ok) {
        if (response.status === 422 && result.fields) {
          showFieldErrors(result.fields);
        }
        showMessage(
          result.error || 'Something went wrong. Please check the form and try again.'
        );
        return;
      }

      successRef.textContent =
        (result.application && result.application.reference) || '—';
      if (pageHead) pageHead.classList.add('hidden');
      form.classList.add('hidden');
      successCard.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      showMessage(
        'Could not reach the backend. Make sure it is running, then try again.'
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit application';
    }
  });
})();
