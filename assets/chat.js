/* Ask Iqra: a side help panel that answers from this site's own content.
   Runs entirely in the browser. Nothing is sent, stored or tracked. */
(function () {
  var EMAIL = 'iqra.signs26@gmail.com';
  var IG = 'https://www.instagram.com/iqra.signs/';
  var YT = 'https://www.youtube.com/@iqra.signs';

  // k: keywords and phrases (phrases score double). a: answer HTML (authored here, trusted).
  var FAQ = [
    { q: 'What is Iqra?',
      k: ['iqra', 'who are you', 'what is iqra', 'about', 'channel', 'siapa'],
      a: 'Iqra makes short animated videos about the Quran and hadith, one sign at a time. Every video cites its source. You can watch on <a href="' + YT + '">YouTube</a> or <a href="' + IG + '">Instagram</a> (@iqra.signs).' },
    { q: 'What is Iqra Publisher?',
      k: ['publisher', 'app', 'tool', 'what does it do', 'upload', 'schedule', 'scheduled'],
      a: 'Iqra Publisher is our private tool. It uploads videos we made, with their captions, to our own Instagram, Facebook, TikTok and YouTube accounts at a scheduled time.' },
    { q: 'Can I use the app?',
      k: ['sign up', 'signup', 'register', 'download', 'install', 'use the app', 'can i use', 'access', 'account', 'public', 'join'],
      a: 'No. Iqra Publisher is used only by the Iqra team and is not offered to the public. There is nothing to sign up for or download.' },
    { q: 'What data do you collect?',
      k: ['data', 'collect', 'personal', 'information', 'privacy', 'my data', 'track', 'tracking', 'store', 'stored', 'token', 'secure', 'safe', 'data saya'],
      a: 'None about you. The app only uses a login token for our own YouTube channel, with the single permission to upload videos. It does not read comments, analytics or subscriber lists. The token is stored encrypted in GitHub Actions secrets. Full details are in the <a href="privacy.html">Privacy Policy</a>.' },
    { q: 'Do you use cookies?',
      k: ['cookie', 'cookies', 'analytics', 'this chat', 'chatbot', 'bot', 'are you ai', 'ai'],
      a: 'No. The site and the app use no cookies or tracking. This help panel runs only in your browser: your questions are not sent anywhere or saved.' },
    { q: 'How do I revoke access or delete data?',
      k: ['revoke', 'delete', 'remove', 'deletion', 'disconnect', 'permission', 'permissions', 'erase', 'padam'],
      a: 'Access can be revoked any time on the <a href="https://security.google.com/settings/security/permissions">Google security settings page</a>. When access is revoked, or on request by email, we delete the stored token within 7 days. We keep no other data.' },
    { q: 'How does it use YouTube?',
      k: ['youtube', 'api', 'google', 'terms', 'tos', 'terms of service', 'youtube api'],
      a: 'The app uses YouTube API Services to upload our own videos to our channel. Using it means agreeing to the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>; the <a href="https://policies.google.com/privacy">Google Privacy Policy</a> also applies. Our own terms are <a href="./#terms">here</a>.' },
    { q: 'Where can I watch the videos?',
      k: ['watch', 'video', 'videos', 'where', 'follow', 'instagram', 'tiktok', 'facebook', 'subscribe', 'tonton'],
      a: 'Find us as @iqra.signs on <a href="' + YT + '">YouTube</a> and <a href="' + IG + '">Instagram</a>. We also post to TikTok and Facebook.' },
    { q: 'I have a question about a verse or hadith',
      k: ['verse', 'ayat', 'ayah', 'surah', 'hadith', 'hadis', 'quran', 'source', 'sources', 'reference', 'correction', 'mistake', 'wrong', 'error', 'ruling', 'fatwa', 'meaning', 'tafsir'],
      a: 'Each video cites its source on screen. For a question about a particular verse or hadith, or to point out a mistake, please message the team directly so a person can reply. This panel does not give religious rulings.', handoff: true },
    { q: 'How do I contact you?',
      k: ['contact', 'email', 'message', 'dm', 'reach', 'talk', 'human', 'person', 'collab', 'collaboration', 'suggest', 'suggestion', 'topic', 'business', 'hubungi'],
      a: 'Email <a href="mailto:' + EMAIL + '">' + EMAIL + '</a> or message <a href="' + IG + '">@iqra.signs</a> on Instagram.', handoff: true }
  ];
  var GREET = /^(hi|hello|hey|salam|assalamu?alaikum|assalamualaikum|as-salamu alaykum|selamat)\b/;
  var THANKS = /^(thanks|thank you|thx|terima kasih|jazakallah)/;

  function norm(s) { return ' ' + s.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').replace(/\s+/g, ' ').trim() + ' '; }
  function words(s) { return s.trim().split(' ').map(function (w) { return w.replace(/s$/, ''); }); }

  function match(text) {
    var t = norm(text), ws = words(t), best = null, top = 0;
    FAQ.forEach(function (f) {
      var score = 0;
      f.k.forEach(function (k) {
        if (k.indexOf(' ') > -1) { if (t.indexOf(' ' + k + ' ') > -1) score += 2; }
        else if (ws.indexOf(k.replace(/s$/, '')) > -1) score += 1;
      });
      if (score > top) { top = score; best = f; }
    });
    return best;
  }

  function handoffHTML(question) {
    var body = question ? encodeURIComponent(question) : '';
    return '<div class="qa-hand"><a class="qa-pill" href="mailto:' + EMAIL + '?subject=' +
      encodeURIComponent('Question from the website') + (body ? '&body=' + body : '') +
      '">Email the team</a><a class="qa-pill" href="' + IG + '" target="_blank" rel="noopener">Message on Instagram</a></div>';
  }

  var root = document.createElement('div');
  root.innerHTML =
    '<button class="qa-launch" type="button" aria-controls="qa-panel" aria-expanded="false"><span class="dot"></span>Ask a question</button>' +
    '<aside class="qa-panel" id="qa-panel" role="dialog" aria-modal="false" aria-labelledby="qa-title" hidden>' +
      '<div class="qa-head"><div><p class="eyebrow">Help</p><h2 id="qa-title">Ask Iqra</h2></div>' +
      '<button class="qa-close" type="button" aria-label="Close">&times;</button></div>' +
      '<div class="qa-log" aria-live="polite"></div>' +
      '<div class="qa-chips"></div>' +
      '<form class="qa-form"><label class="qa-sr" for="qa-input">Your question</label>' +
      '<input id="qa-input" type="text" autocomplete="off" maxlength="300" placeholder="Type your question">' +
      '<button type="submit">Send</button></form>' +
      '<p class="qa-note">Answers come from this site. Nothing you type is sent or saved.</p>' +
    '</aside>';
  document.body.appendChild(root);

  var launch = root.querySelector('.qa-launch'), panel = root.querySelector('.qa-panel'),
      log = root.querySelector('.qa-log'), chips = root.querySelector('.qa-chips'),
      form = root.querySelector('.qa-form'), input = root.querySelector('#qa-input'),
      closeBtn = root.querySelector('.qa-close'), started = false;

  function say(html, who) {
    var m = document.createElement('div');
    m.className = 'qa-msg qa-' + who;
    if (who === 'me') m.textContent = html; else m.innerHTML = html;
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
  }

  function answer(text) {
    var t = norm(text).trim();
    if (GREET.test(t)) return 'Wa alaikum assalam. Ask me about Iqra, the Publisher app, privacy or how to reach the team.';
    if (THANKS.test(t)) return 'You are welcome. Anything else?';
    var f = match(text);
    if (f) return f.a + (f.handoff ? handoffHTML(text) : '');
    return 'I don’t have an answer for that here. Send it to the team and a person will reply:' + handoffHTML(text);
  }

  function ask(text) {
    text = text.trim();
    if (!text) return;
    say(text, 'me');
    say(answer(text), 'bot');
  }

  FAQ.forEach(function (f) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'qa-chip'; b.textContent = f.q;
    b.addEventListener('click', function () { ask(f.q); input.focus(); });
    chips.appendChild(b);
  });

  var isOpen = false;
  function open() {
    isOpen = true;
    panel.hidden = false;
    requestAnimationFrame(function () { if (isOpen) panel.classList.add('open'); });
    launch.setAttribute('aria-expanded', 'true');
    launch.classList.add('hide');
    if (!started) { started = true; say('Assalamualaikum. Pick a question below or type your own.', 'bot'); }
    input.focus();
  }
  function close() {
    isOpen = false;
    panel.classList.remove('open');
    launch.setAttribute('aria-expanded', 'false');
    launch.classList.remove('hide');
    setTimeout(function () { if (!isOpen) panel.hidden = true; }, 260);
    launch.focus();
  }

  launch.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) close(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); input.value = ''; });
})();
