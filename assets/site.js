

(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  

  var burger = document.querySelector('.burger');
  var nav = document.getElementById('nav');

  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.getAttribute('data-open') === 'true';
      nav.setAttribute('data-open', String(!open));
      burger.setAttribute('aria-expanded', String(!open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.setAttribute('data-open', 'false');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.getAttribute('data-open') === 'true') {
        nav.setAttribute('data-open', 'false');
        burger.setAttribute('aria-expanded', 'false');
        burger.focus();
      }
    });
  }

  
  

  var drawnAlready = false;
  try { drawnAlready = window.sessionStorage.getItem('nr-drawn') === '1'; } catch (err) { drawnAlready = false; }

  document.querySelectorAll('.draw').forEach(function (svg) {
    
    if (reduced || drawnAlready) { svg.classList.remove('draw'); return; }

    svg.querySelectorAll('path').forEach(function (p) {
      var len = 0;
      try { len = p.getTotalLength(); } catch (err) { len = 900; }
      p.style.setProperty('--len', Math.ceil(len));
    });
    requestAnimationFrame(function () { svg.classList.add('go'); });
  });

  if (!reduced && !drawnAlready) {
    try { window.sessionStorage.setItem('nr-drawn', '1'); } catch (err) {  }
  }

  

  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length) {
    if (reduced || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      reveals.forEach(function (el) { io.observe(el); });
      
      window.setTimeout(function () {
        document.querySelectorAll('.reveal:not(.in)').forEach(function (el) {
          var box = el.getBoundingClientRect();
          if (box.top < window.innerHeight * 1.5) { el.classList.add('in'); }
        });
      }, 4000);
    }
  }

  

  document.querySelectorAll('[data-timeline]').forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    if (!tabs.length) { return; }

    function select(idx, focus) {
      tabs.forEach(function (tab, i) {
        var on = i === idx;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(tab.getAttribute('aria-controls'));
        if (panel) { panel.hidden = !on; }
      });
      if (focus) { tabs[idx].focus(); }
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(i, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { next = (i + 1) % tabs.length; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { next = (i - 1 + tabs.length) % tabs.length; }
        if (e.key === 'Home') { next = 0; }
        if (e.key === 'End') { next = tabs.length - 1; }
        if (next !== null) { e.preventDefault(); select(next, true); }
      });
    });

    select(0, false);
  });

  

  document.querySelectorAll('[data-reframe]').forEach(function (root) {
    var btns = root.querySelectorAll('[data-view-btn]');
    var list = root.querySelector('.reframe-list');
    var sets = {
      have: JSON.parse(root.getAttribute('data-have') || '[]'),
      lost: JSON.parse(root.getAttribute('data-lost') || '[]')
    };
    var live = root.querySelector('[data-live]');

    function show(view) {
      btns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-view-btn') === view));
      });
      list.setAttribute('data-view', view);
      list.innerHTML = '';
      sets[view].forEach(function (text) {
        var li = document.createElement('li');
        li.textContent = text;
        list.appendChild(li);
      });
      if (live) {
        live.textContent = view === 'have'
          ? 'Showing what is still yours.'
          : 'Showing what the conditions actually take.';
      }
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function () { show(b.getAttribute('data-view-btn')); });
    });
    show('have');
  });

  
  

  document.querySelectorAll('[data-sorter]').forEach(function (root) {
    var cards = root.querySelectorAll('.sorter-card');
    var scoreEl = root.querySelector('[data-score]');
    var answered = 0, right = 0;

    cards.forEach(function (card) {
      var truth = card.getAttribute('data-answer');           
      var why = card.getAttribute('data-why') || '';
      var btns = card.querySelectorAll('.sorter-btns button');
      var out = card.querySelector('.sorter-ans');

      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (card.getAttribute('data-done') === 'true') { return; }
          card.setAttribute('data-done', 'true');
          var pick = btn.getAttribute('data-pick');
          var correct = pick === truth;
          answered += 1;
          if (correct) { right += 1; }

          btns.forEach(function (b) { b.disabled = true; });
          out.hidden = false;
          out.setAttribute('data-verdict', correct ? 'right' : 'wrong');
          out.innerHTML = '';
          var head = document.createElement('b');
          head.textContent = correct
            ? 'Right. It is ' + (truth === 'scam' ? 'a scam.' : 'real.')
            : 'Not this time. It is ' + (truth === 'scam' ? 'a scam.' : 'real.');
          var body = document.createElement('span');
          body.textContent = why;
          out.appendChild(head);
          out.appendChild(body);

          if (scoreEl) {
            scoreEl.textContent = right + ' of ' + answered + ' called correctly.';
          }
        });
      });
    });
  });

  
  

  var story = document.getElementById('story-form');
  if (story) {

    
    var ENDPOINT = 'https://bn-stories.lukasgreen.workers.dev/story';

    function payload() {
      var d = new FormData(story);
      return {
        anonymous: d.get('anonymous') || '',
        since_release: d.get('since_release') || '',
        years_served: d.get('years_served') || '',
        age: d.get('age') || '',
        gender: d.get('gender') || '',
        gender_other: d.get('gender_other') || '',
        answer_hardest: d.get('answer_hardest') || '',
        answer_helped: d.get('answer_helped') || '',
        answer_untold: d.get('answer_untold') || '',
        answer_advice: d.get('answer_advice') || '',
        name: d.get('name') || '',
        email: d.get('email') || '',
        consent_keep: d.get('consent_keep') || '',
        consent_quote: d.get('consent_quote') || '',
        consent_text: 'May we keep this and learn from it? / May we quote this, without your name, without asking again?',
        bn_hp_q: d.get('bn_hp_q') || ''
      };
    }

    function asText(p) {
      var L = [];
      L.push('A story submitted through the Better Neighbors website.');
      L.push('');
      L.push('How long since release: ' + (p.since_release || 'not given'));
      L.push('How long inside: ' + (p.years_served || 'not given'));
      L.push('Age: ' + (p.age || 'not given'));
      L.push('Identifies as: ' + (p.gender || 'not given'));
      L.push('Name or initials: ' + (p.name || 'not given'));
      L.push('Reply address: ' + (p.email || 'not given'));
      L.push('Anonymous: ' + (p.anonymous || 'not given'));
      L.push('May be quoted without asking again: ' + (p.consent_quote === 'Yes' ? 'yes' : 'NO'));
      L.push('');
      L.push('THE HARDEST PART OF BEING RELEASED');
      L.push(p.answer_hardest || '');
      L.push('');
      L.push('WHO AND WHAT ACTUALLY HELPED');
      L.push(p.answer_helped || '');
      L.push('');
      L.push('REENTRY INFORMATION THEY DID NOT RECEIVE');
      L.push(p.answer_untold || '');
      L.push('');
      L.push('ONE THING THEY WOULD TELL SOMEBODY GETTING OUT');
      L.push(p.answer_advice || '');
      return L.join('\n');
    }

    
    var anonSel = document.getElementById('anonymous');
    var idBlock = document.getElementById('identity-block');
    function syncAnon() {
      var wantsName = anonSel.value === 'No';
      idBlock.hidden = !wantsName;
      idBlock.querySelectorAll('input').forEach(function (i) {
        i.disabled = !wantsName;
        if (!wantsName) { i.value = ''; }
      });
    }
    if (anonSel && idBlock) { anonSel.addEventListener('change', syncAnon); syncAnon(); }

    var genderSel = document.getElementById('gender');
    var genderOther = document.getElementById('gender-other-field');
    function syncGender() {
      var writeIn = genderSel.value === 'Another way';
      genderOther.hidden = !writeIn;
      var input = document.getElementById('gender_other');
      if (input) { input.disabled = !writeIn; if (!writeIn) { input.value = ''; } }
    }
    if (genderSel && genderOther) { genderSel.addEventListener('change', syncGender); syncGender(); }

    
    var REQUIRED = [
      ['anonymous', 'whether you want this to be anonymous'],
      ['since_release', 'how long since you came home'],
      ['years_served', 'how long you were inside'],
      ['age', 'your age range'],
      ['gender', 'how you identify'],
      ['consent_keep', 'whether we may keep this'],
      ['consent_quote', 'whether we may quote this']
    ];

    function sendStory(e) {
      if (e) { e.preventDefault(); }

      var p = payload();
      var out = document.getElementById('story-result');
      var pre = document.getElementById('story-text');
      var note = document.getElementById('story-note');
      var btn = document.getElementById('story-send');

      if (!p.answer_hardest && !p.answer_helped && !p.answer_untold && !p.answer_advice) {
        note.innerHTML = '<b>There is nothing written yet.</b><br><br>Answer at least one of the four questions and press Send again.';
        pre.value = '';
        out.hidden = false;
        out.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        return;
      }

      var missing = [];
      REQUIRED.forEach(function (pair) {
        var el = document.getElementById(pair[0]);
        if (el && !el.value) { missing.push(pair[1]); }
      });
      if (missing.length) {
        var first = document.getElementById(
          REQUIRED.filter(function (r) { return !document.getElementById(r[0]).value; })[0][0]
        );
        note.innerHTML = '<b>' + (missing.length === 1 ? 'One answer is missing.' : missing.length + ' answers are missing.')
          + '</b><br><br>Still to answer: ' + missing.join(', ') + '.<br><br>'
          + 'Every one of them can be answered with "I would rather not say" if you would rather not.';
        pre.value = '';
        out.hidden = false;
        out.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        if (first) { first.focus(); }
        return;
      }

      if (p.consent_keep !== 'Yes') {
        note.innerHTML = '<b>We cannot keep this without your permission.</b><br><br>You answered no to us keeping it and learning from it, so there is nothing we are allowed to do with it. Change that answer if you would like us to have it, or close this page and nothing is stored.';
        pre.value = '';
        out.hidden = false;
        out.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = 'Sending'; }

      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p)
      }).then(function (r) {
        return r.json().then(function (j) { return { ok: r.ok, body: j }; });
      }).then(function (res) {
        if (!res.ok || !res.body || !res.body.ok) { throw new Error('not stored'); }

        
        note.innerHTML =
          '<b>It arrived. Thank you.</b><br><br>' +
          'Keep the code below if there is any chance you will want this taken back. ' +
          'It is the only way we can find your story again, because we do not know who ' +
          'you are. Sending it back to us takes the story out of our records straight ' +
          'away, and out of our automatic backups within seven days.';
        pre.value = res.body.receipt || '';
        var lbl = out.querySelector('.label');
        if (lbl) { lbl.textContent = 'Your code for taking this back'; }
        var hlp = out.querySelector('.help');
        if (hlp) { hlp.textContent = 'Write it down or copy it somewhere. We cannot show it to you again.'; }

        
        story.reset();
        story.hidden = true;
      }).catch(function () {
        
        pre.value = asText(p);

        if (p.anonymous === 'No') {
          note.innerHTML =
            '<b>That did not reach us, so your email app should have opened instead.</b><br><br>' +
            'It is not sent until you press send in that app. If nothing opened, or you do ' +
            'not use email on this device, copy the text below and send it any way you like. ' +
            'We would rather tell you this plainly than show you a thank you for a message ' +
            'that never left. Nothing you typed has been lost.';
          window.location.href = 'mailto:Robin@bneighbors.org'
            + '?subject=' + encodeURIComponent('Better Neighbors, a story')
            + '&body=' + encodeURIComponent(asText(p));
        } else {
          note.innerHTML =
            '<b>That did not reach us, and your words are safe below.</b><br><br>' +
            'We have deliberately NOT opened your email app, because your own address would ' +
            'be sitting at the top of it and you asked to stay anonymous. Copy the text below ' +
            'and send it from any address you like, including one you make up for this. ' +
            'Nothing you typed has been lost, and nothing has left this page.';
        }
      }).then(function () {
        if (btn) { btn.disabled = false; btn.textContent = 'Send this'; }
        out.hidden = false;
        out.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      });
    }

    var sendBtn = document.getElementById('story-send');
    if (sendBtn) { sendBtn.addEventListener('click', sendStory); }
    story.addEventListener('submit', sendStory);

    var copyBtn = document.getElementById('story-copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var pre = document.getElementById('story-text');
        pre.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        if (navigator.clipboard) {
          navigator.clipboard.writeText(pre.value).then(function () {
            copyBtn.textContent = 'Copied';
          }, function () {
            copyBtn.textContent = ok ? 'Copied' : 'Select the text above and copy it';
          });
        } else {
          copyBtn.textContent = ok ? 'Copied' : 'Select the text above and copy it';
        }
      });
    }
  }

  

  var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  document.querySelectorAll('#nav a[href]').forEach(function (a) {
    var target = a.getAttribute('href').split('/').pop().toLowerCase();
    if (target === here) { a.setAttribute('aria-current', 'page'); }
  });
})();

(function () {
  'use strict';

  var reduced = window.matchMedia &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  
  
  document.querySelectorAll('.split').forEach(function (el) {
    if (el.children.length) { return; }          
    var words = el.textContent.trim().split(/\s+/);
    if (words.length > 40) { return; }           
    el.textContent = '';
    words.forEach(function (word, i) {
      var w = document.createElement('span');
      w.className = 'w';
      var inner = document.createElement('i');
      inner.style.setProperty('--i', i);
      inner.textContent = word;
      w.appendChild(inner);
      el.appendChild(w);
      if (i < words.length - 1) { el.appendChild(document.createTextNode(' ')); }
    });
  });

  
  
  var animated = document.querySelectorAll('.split, .wipe, .ladder');
  if (animated.length) {
    if (reduced || !hasIO) {
      animated.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      animated.forEach(function (el) { io.observe(el); });
      window.setTimeout(function () {
        document.querySelectorAll('.split:not(.in), .wipe:not(.in), .ladder:not(.in)')
          .forEach(function (el) { el.classList.add('in'); });
      }, 4000);
    }
  }

  
  
  var drifters = Array.prototype.slice.call(document.querySelectorAll('[data-drift]'));
  if (drifters.length && !reduced) {
    var ticking = false;
    var update = function () {
      var vh = window.innerHeight;
      drifters.forEach(function (el) {
        var box = el.getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) { return; }
        var p = 1 - (box.top + box.height) / (vh + box.height);
        el.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
      });
      ticking = false;
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  

  

  
  
  document.querySelectorAll('.marq-track').forEach(function (track) {
    var run = track.firstElementChild;
    if (!run) { return; }
    var copy = run.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.appendChild(copy);
  });

})();
