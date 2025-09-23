(function(){
  const $ = sel => document.querySelector(sel);
  const messagesEl = $('#messages');
  const promptEl = $('#prompt');
  const modelEl = $('#model'); // may be null after removing model input
  const personaEl = $('#persona');
  const tempEl = $('#temperature');
  const convoList = $('#convoList');
  // student list removed per request

  function addMsg(text, cls){
    const d = document.createElement('div'); d.className = 'msg '+cls; d.textContent = text; messagesEl.appendChild(d); messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  async function loadConvs(){
    try{
      const r = await fetch('/conversations');
      const rows = await r.json();
      convoList.innerHTML = '';
      rows.forEach(rw=>{
        const el = document.createElement('div'); el.className='convo-item'; el.textContent = `#${rw.id} ${new Date(rw.created_at).toLocaleString()}`;
        el.addEventListener('click', ()=>{
          messagesEl.innerHTML = '';
          addMsg(rw.prompt,'user');
          addMsg(rw.response,'bot');
        });
        convoList.appendChild(el);
      });
    }catch(e){ console.error(e); }
  }

  // student-related UI and details removed

  async function loadPersonas(){
    try{
      const r = await fetch('/personas');
      const rows = await r.json();
      personaEl.innerHTML = '';
      rows.forEach(p=>{
        const o = document.createElement('option'); o.value=p.id; o.textContent = p.name; personaEl.appendChild(o);
      });
      // choose default persona if available
      const defaultPersona = rows.find(x=>x.id==='veridianmind') ? 'veridianmind' : (rows[0] && rows[0].id);
      if(defaultPersona) personaEl.value = defaultPersona;
      // Update visible label if present
      const label = document.getElementById('personaLabel');
      if(label){
        const current = rows.find(rw=>rw.id === personaEl.value);
        label.textContent = current ? current.name : (rows[0] ? rows[0].name : 'Persona');
      }
    }catch(e){ console.error(e); }
  }

  // Auto-populate model input: prefer localStorage, then server config, then placeholder
  async function initModelInput(){
    try{
      if(!modelEl) return; // no model input on the page
      const stored = localStorage.getItem('vm:model');
      if(stored){ modelEl.value = stored; return; }
      const r = await fetch('/config');
      if(r.ok){
        const cfg = await r.json();
        if(cfg && cfg.model) modelEl.value = cfg.model;
      }
    }catch(e){ console.warn('failed to load model config', e); }
  }

  // persist when user edits the model field (only if the element exists)
  if(modelEl){
    modelEl.addEventListener('change', ()=>{
      try{ localStorage.setItem('vm:model', modelEl.value.trim()); }catch(e){}
    });
  }

  $('#composer').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const prompt = promptEl.value.trim(); if(!prompt) return;
  const model = modelEl ? modelEl.value.trim() : '';
    const persona = personaEl.value;
    const temperature = parseFloat(tempEl.value);

    addMsg(prompt,'user'); promptEl.value='';
    const botPlaceholder = document.createElement('div'); botPlaceholder.className='msg bot'; botPlaceholder.textContent='...'; messagesEl.appendChild(botPlaceholder); messagesEl.scrollTop = messagesEl.scrollHeight;
    try{
  const payload = { prompt, persona, temperature };
  if (model) payload.model = model;
  const r = await fetch('/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      const data = await r.json();
      if(!r.ok) throw new Error(data.error || JSON.stringify(data));
      botPlaceholder.textContent = data.response;
      await loadConvs();
    }catch(err){ botPlaceholder.textContent = String(err); }
  });

  $('#clearConvs').addEventListener('click', async ()=>{
    if(!confirm('Clear all saved conversations?')) return;
    const r = await fetch('/conversations',{method:'DELETE'});
    if(!r.ok) alert('failed'); else { await loadConvs(); messagesEl.innerHTML=''; }
  });

  $('#exportConvs').addEventListener('click', async ()=>{
    const r = await fetch('/conversations'); const rows = await r.json();
    const blob = new Blob([JSON.stringify(rows,null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='conversations.json'; a.click(); URL.revokeObjectURL(url);
  });

  // Onboarding: prompt for user details if not already saved
  function updateAvatarLabel() {
    const user = JSON.parse(localStorage.getItem('vm:user') || 'null');
    const avatar = document.getElementById('userAvatarBtn');
    if(avatar){
      if(user && user.name){
        // show initials or short name
        const parts = user.name.split(' ');
        const initials = parts.length>1 ? (parts[0][0]+parts[1][0]) : parts[0].slice(0,2);
        avatar.textContent = initials.toUpperCase();
        avatar.title = `${user.name} · Age ${user.age} · ${user.education}`;
      } else {
        avatar.textContent = 'VM';
        avatar.title = 'Account';
      }
    }
  }

  function showOnboardingIfNeeded(){
    const user = JSON.parse(localStorage.getItem('vm:user') || 'null');
    const overlay = document.getElementById('onboarding');
    if(!user && overlay){ overlay.style.display='grid'; }
    else if(overlay){ overlay.style.display='none'; }
    updateAvatarLabel();
  }

  // wire onboarding controls
  const enterBtn = document.getElementById('enterApp');
  if(enterBtn){
    enterBtn.addEventListener('click', ()=>{
      const name = document.getElementById('userName').value.trim();
      const age = document.getElementById('userAge').value.trim();
      const edu = document.getElementById('userEducation').value;
      if(!name) return alert('Please enter your name');
      const user = { name, age: age || null, education: edu };
      localStorage.setItem('vm:user', JSON.stringify(user));
      // show subject selection next
      const bioCard = enterBtn.closest('.onboard-card');
      if(bioCard) bioCard.style.display = 'none';
      const subj = document.getElementById('subjectSelection');
      if(subj) subj.style.display = 'block';
    });
  }

  // Clicking avatar can re-open onboarding
  const avatarBtn = document.getElementById('userAvatarBtn');
  if(avatarBtn){ avatarBtn.addEventListener('click', ()=>{ const overlay = document.getElementById('onboarding'); if(overlay) overlay.style.display='grid'; }); }

  // subject selection handlers
  const subMath = document.getElementById('subMath');
  const subEnglish = document.getElementById('subEnglish');
  function finishOnboardingWithSubject(subject){
    const user = JSON.parse(localStorage.getItem('vm:user') || 'null');
    if(!user) return alert('Please enter your details first');
    user.subject = subject;
    localStorage.setItem('vm:user', JSON.stringify(user));
    // close overlay
    const overlay = document.getElementById('onboarding'); if(overlay) overlay.style.display='none';
    updateAvatarLabel();
    // show starter message in chat
    addMsg(`Hi ${user.name}. You've selected ${subject}. Let's start with a short introduction to ${subject}.`, 'bot');
  }
  if(subMath) subMath.addEventListener('click', ()=> finishOnboardingWithSubject('Mathematics'));
  if(subEnglish) subEnglish.addEventListener('click', ()=> finishOnboardingWithSubject('English'));

  loadPersonas(); loadConvs(); initModelInput(); showOnboardingIfNeeded();
})();
