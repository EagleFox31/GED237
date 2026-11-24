/*
 * E-Dossier public landing page behaviour.
 * ES5 only (target browsers: Chrome 107+, Firefox 115+): var, function, no arrow
 * functions, no optional chaining. Loaded with "defer" so the DOM is ready.
 * No inline handlers in landing.html: the Content-Security-Policy forbids them.
 */
(function () {
  'use strict';

  var lastNoteTrigger = null;

  function byId(id) {
    return document.getElementById(id);
  }

  function each(selector, fn) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) {
      fn(nodes[i]);
    }
  }

  function show(el, visible) {
    if (!el) return;
    if (visible) {
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  /* Logo: the icon lives at the root (nginx image) or under /edossier/ (dev server). */
  function useFallbackSrc(img) {
    var fallback = img.getAttribute('data-fallback-src');
    if (!fallback || img.getAttribute('data-fallback-used')) return;
    img.setAttribute('data-fallback-used', '1');
    img.src = fallback;
  }

  each('img[data-fallback-src]', function (img) {
    img.addEventListener('error', function () {
      useFallbackSrc(img);
    });
    // The error may have fired before this deferred script ran.
    if (img.complete && img.naturalWidth === 0) {
      useFallbackSrc(img);
    }
  });

  /* Role filter: toggle buttons with aria-pressed. */
  function selectRole(role) {
    each('[data-role-btn]', function (btn) {
      var active = btn.getAttribute('data-role-btn') === role;
      btn.className = active ? 'role-btn active' : 'role-btn';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    each('[data-role-card]', function (card) {
      var match = role === 'all' || card.getAttribute('data-role-card') === role;
      card.style.opacity = match ? '1' : '0.32';
      card.style.transform = match && role !== 'all' ? 'scale(1.02)' : 'scale(1)';
    });
  }

  each('[data-role-btn]', function (btn) {
    btn.addEventListener('click', function () {
      selectRole(btn.getAttribute('data-role-btn'));
    });
  });

  /* Demo request form. */
  var form = byId('demoForm');

  function fieldValue(id) {
    var el = byId(id);
    return el ? (el.value || '').trim() : '';
  }

  function contactEmail() {
    return (form && form.getAttribute('data-contact-email')) || 'ged237@trigenys.com';
  }

  function showFallback(nom, min, contact, dir) {
    var summary =
      'Demande de présentation E-Dossier\n' +
      '- Nom et fonction : ' + nom + '\n' +
      '- Ministère / Organisme : ' + min + '\n' +
      '- Contact : ' + contact + '\n' +
      '- Direction envisagée : ' + (dir || 'Non précisée');
    var subject = encodeURIComponent('Demande de présentation E-Dossier — ' + min);
    var body = encodeURIComponent(summary);
    byId('formSummary').textContent = summary;
    byId('mailtoLink').setAttribute(
      'href',
      'mailto:' + contactEmail() + '?subject=' + subject + '&body=' + body
    );
    show(byId('copyConfirm'), false);
    show(byId('formResult'), true);
  }

  function submitDemo(e) {
    e.preventDefault();
    var nom = fieldValue('f-nom');
    var min = fieldValue('f-min');
    var contact = fieldValue('f-contact');
    var dir = fieldValue('f-dir');
    var website = fieldValue('f-website');
    var btn = byId('demoSubmitBtn');
    var okBox = byId('formSentOk');
    var invalidBox = byId('formInvalid');
    var contactInput = byId('f-contact');

    show(okBox, false);
    show(invalidBox, false);
    show(byId('formResult'), false);
    if (contactInput) contactInput.removeAttribute('aria-invalid');
    btn.disabled = true;
    btn.textContent = 'Envoi en cours...';

    fetch('/api/v1/public/demo-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name_role: nom,
        organization: min,
        contact: contact,
        target_unit: dir || null,
        website: website || null
      })
    })
      .then(function (res) {
        if (res.status === 422) {
          var invalid = new Error('invalid');
          invalid.invalid = true;
          throw invalid;
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        okBox.textContent =
          (data && data.message) || 'Votre demande a bien été envoyée. Notre équipe vous recontactera rapidement.';
        show(okBox, true);
        form.reset();
      })
      .catch(function (err) {
        if (err && err.invalid) {
          show(invalidBox, true);
          if (contactInput) {
            contactInput.setAttribute('aria-invalid', 'true');
            contactInput.focus();
          }
          return;
        }
        showFallback(nom, min, contact, dir);
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = 'Envoyer la demande';
      });
  }

  if (form) {
    form.addEventListener('submit', submitDemo);
  }

  /* Copy the fallback message. */
  function fallbackCopy(text, cb) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      if (cb) cb();
    } catch (err) {
      // Copy refused by the browser: the text stays visible for manual copy.
    }
    document.body.removeChild(ta);
  }

  function copyDemoSummary() {
    var text = byId('formSummary').textContent || '';
    var done = function () {
      show(byId('copyConfirm'), true);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  each('[data-copy-summary]', function (btn) {
    btn.addEventListener('click', copyDemoSummary);
  });

  /* Printable A4 note: accessible modal (Escape, focus trap, focus return). */
  var modal = byId('pdfModal');

  function isModalOpen() {
    return !!modal && modal.className.indexOf('open') !== -1;
  }

  function openNote(trigger) {
    if (!modal) return;
    lastNoteTrigger = trigger || document.activeElement;
    modal.className = 'modal-backdrop open';
    var closeBtn = byId('pdfCloseBtn');
    if (closeBtn) closeBtn.focus();
  }

  function closeNote() {
    if (!isModalOpen()) return;
    modal.className = 'modal-backdrop';
    if (lastNoteTrigger && typeof lastNoteTrigger.focus === 'function') {
      lastNoteTrigger.focus();
    }
  }

  each('[data-open-note]', function (btn) {
    btn.addEventListener('click', function () {
      openNote(btn);
    });
  });
  each('[data-close-note]', function (btn) {
    btn.addEventListener('click', closeNote);
  });
  each('[data-print]', function (btn) {
    btn.addEventListener('click', function () {
      window.print();
    });
  });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeNote();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!isModalOpen()) return;
    if (e.key === 'Escape') {
      closeNote();
      return;
    }
    if (e.key === 'Tab') {
      var first = byId('pdfCloseBtn');
      var last = byId('pdfPrintBtn');
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
})();
