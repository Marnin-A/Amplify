'use strict';

(() => {
  const TOKEN_KEY = 'ugmarket-admin-token';

  const gate = document.getElementById('gate');
  const consoleEl = document.getElementById('console');
  const tokenForm = document.getElementById('tokenForm');
  const tokenInput = document.getElementById('tokenInput');
  const gateError = document.getElementById('gateError');
  const appList = document.getElementById('appList');
  const emptyState = document.getElementById('emptyState');
  const emptyText = document.getElementById('emptyText');
  const toastEl = document.getElementById('toast');
  const refreshBtn = document.getElementById('refreshBtn');
  const signOutBtn = document.getElementById('signOutBtn');

  let token = sessionStorage.getItem(TOKEN_KEY) || '';
  let applications = [];
  let activeFilter = 'pending';
  let toastTimer = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function anchor(href, text, external) {
    const link = el('a', '', text);
    link.href = href;
    if (external) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
    return link;
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  function formatNumber(value) {
    return Number(value).toLocaleString('en-GB');
  }

  function setGateError(text) {
    gateError.textContent = text || '';
    gateError.classList.toggle('visible', Boolean(text));
  }

  function showToast(text, isError) {
    toastEl.textContent = text;
    toastEl.className = `toast show${isError ? ' error' : ''}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 4000);
  }

  async function api(path, options = {}) {
    const headers = {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    };
    if (options.body) headers['Content-Type'] = 'application/json';

    const response = await fetch(path, { ...options, headers });
    let data = {};
    try {
      data = await response.json();
    } catch {
      // fall through to the status-based error below
    }
    if (!response.ok) {
      const error = new Error(
        data.error || `Request failed (${response.status}).`
      );
      error.status = response.status;
      error.fields = data.fields;
      throw error;
    }
    return data;
  }

  function lock(message) {
    sessionStorage.removeItem(TOKEN_KEY);
    token = '';
    applications = [];
    appList.replaceChildren();
    gate.classList.remove('hidden');
    consoleEl.classList.add('hidden');
    tokenInput.value = '';
    setGateError(message || '');
    tokenInput.focus();
  }

  function renderStats(stats) {
    document.getElementById('pendingCount').textContent = formatNumber(
      stats.pending || 0
    );
    document.getElementById('approvedCount').textContent = formatNumber(
      stats.approved || 0
    );
    document.getElementById('rejectedCount').textContent = formatNumber(
      stats.rejected || 0
    );
    document.getElementById('artistCount').textContent = formatNumber(
      stats.artists || 0
    );
  }

  function metaItem(label, value) {
    const item = el('div');
    item.append(el('span', 'meta-label', label));
    const valueEl = el('span', 'meta-value');
    if (value instanceof Node) {
      valueEl.append(value);
    } else {
      valueEl.textContent =
        value === undefined || value === null || value === '' ? '—' : String(value);
    }
    item.append(valueEl);
    return item;
  }

  function buildCard(app) {
    const card = el('article', 'app-card');

    const top = el('div', 'app-top');
    const identity = el('div');
    identity.append(
      el('h2', 'app-name', app.artistName),
      el(
        'span',
        'app-ref',
        `${app.reference} · submitted ${formatDate(app.createdAt)}`
      )
    );
    top.append(identity, el('span', `chip ${app.status}`, app.status));
    card.append(top);

    const meta = el('div', 'app-meta');
    meta.append(
      metaItem('Email', anchor(`mailto:${app.email}`, app.email)),
      metaItem('Phone', app.phone),
      metaItem('City', app.city),
      metaItem('Genre', app.genre),
      metaItem(
        'Spotify',
        anchor(app.spotifyUrl, 'Open artist page', true)
      ),
      metaItem(
        'Monthly listeners',
        app.monthlyListeners == null
          ? 'Not provided'
          : `${formatNumber(app.monthlyListeners)} · self-reported`
      )
    );
    if (app.socials) meta.append(metaItem('Socials', app.socials));
    card.append(meta);

    if (app.bio) {
      card.append(el('p', 'app-bio', app.bio));
    }

    if (app.status === 'pending') {
      const note = document.createElement('textarea');
      note.className = 'note-input';
      note.maxLength = 500;
      note.placeholder = 'Internal note (optional) — why you approved or rejected';
      note.setAttribute('aria-label', `Review note for ${app.artistName}`);
      card.append(note);

      const actions = el('div', 'app-actions');
      const approveBtn = el('button', 'btn btn-sm btn-primary', 'Approve & list');
      approveBtn.type = 'button';
      approveBtn.addEventListener('click', () => {
        review(app, 'approve', note.value, card);
      });
      const rejectBtn = el('button', 'btn btn-sm btn-danger', 'Reject');
      rejectBtn.type = 'button';
      rejectBtn.addEventListener('click', () => {
        review(app, 'reject', note.value, card);
      });
      actions.append(approveBtn, rejectBtn);
      card.append(actions);
    } else {
      if (app.reviewedAt) {
        card.append(
          el('p', 'app-ref', `Reviewed ${formatDate(app.reviewedAt)}`)
        );
      }
      if (app.adminNote) {
        const note = el('p', 'review-note');
        note.append(
          el('strong', '', 'Note: '),
          document.createTextNode(app.adminNote)
        );
        card.append(note);
      }
      if (app.status === 'approved' && app.artistSlug) {
        const actions = el('div', 'app-actions');
        const publicLink = anchor(
          `/api/artists/${encodeURIComponent(app.artistSlug)}`,
          'View public artist record',
          true
        );
        publicLink.className = 'panel-link';
        actions.append(publicLink);
        card.append(actions);
      }
    }

    return card;
  }

  function renderList() {
    const filtered =
      activeFilter === 'all'
        ? applications
        : applications.filter((app) => app.status === activeFilter);

    appList.replaceChildren(...filtered.map(buildCard));
    emptyState.classList.toggle('hidden', filtered.length > 0);

    const emptyMessages = {
      pending: 'New applications will appear in this queue.',
      approved: 'Approved applications will appear here.',
      rejected: 'Rejected applications will appear here.',
      all: 'Applications will appear here.'
    };
    emptyText.textContent = emptyMessages[activeFilter] || emptyMessages.all;
  }

  async function loadAll() {
    const [stats, list] = await Promise.all([
      api('/api/admin/stats'),
      api('/api/admin/applications')
    ]);
    applications = Array.isArray(list.applications) ? list.applications : [];
    renderStats(stats);
    renderList();
  }

  async function unlock() {
    setGateError('');
    try {
      await loadAll();
      gate.classList.add('hidden');
      consoleEl.classList.remove('hidden');
    } catch (error) {
      if (error.status === 401) {
        lock('That token was not accepted.');
        return;
      }
      gate.classList.remove('hidden');
      consoleEl.classList.add('hidden');
      setGateError(error.message || 'Could not reach the backend.');
    }
  }

  async function review(app, action, note, card) {
    const question =
      action === 'approve'
        ? `Approve ${app.artistName} and add them to the public index?`
        : `Reject ${app.artistName}’s application?`;
    if (!window.confirm(question)) return;

    card.querySelectorAll('button').forEach((button) => {
      button.disabled = true;
    });

    try {
      await api(`/api/admin/applications/${app.id}/${action}`, {
        method: 'POST',
        body: JSON.stringify({ note: note.trim() })
      });
      showToast(
        action === 'approve'
          ? `${app.artistName} is now listed.`
          : `${app.artistName} was rejected.`
      );
      await loadAll();
    } catch (error) {
      if (error.status === 401) {
        lock('Your session expired. Enter the token again.');
        return;
      }
      showToast(error.message, true);
      card.querySelectorAll('button').forEach((button) => {
        button.disabled = false;
      });
      if (error.status === 409) {
        loadAll().catch(() => {});
      }
    }
  }

  tokenForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = tokenInput.value.trim();
    if (!value) {
      setGateError('Enter the admin token.');
      tokenInput.focus();
      return;
    }
    token = value;
    sessionStorage.setItem(TOKEN_KEY, token);
    unlock();
  });

  tokenInput.addEventListener('input', () => setGateError(''));

  document.querySelectorAll('.filter-btn').forEach((button) => {
    button.addEventListener('click', () => {
      activeFilter = button.dataset.filter;
      document.querySelectorAll('.filter-btn').forEach((other) => {
        const active = other === button;
        other.classList.toggle('active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      renderList();
    });
  });

  refreshBtn.addEventListener('click', async () => {
    refreshBtn.disabled = true;
    try {
      await loadAll();
      showToast('Queue refreshed.');
    } catch (error) {
      if (error.status === 401) {
        lock('Your session expired. Enter the token again.');
      } else {
        showToast(error.message, true);
      }
    } finally {
      refreshBtn.disabled = false;
    }
  });

  signOutBtn.addEventListener('click', () => lock(''));

  if (token) {
    unlock();
  } else {
    tokenInput.focus();
  }
})();
