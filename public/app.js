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

  loadPersonas(); loadConvs(); initModelInput();
})();
