const ROOT = 'https://generativelanguage.googleapis.com/v1beta'
export async function geminiRequest(path, key, body, signal) {
  if (!key.trim()) throw new Error('Configure sua chave do Gemini primeiro.')
  const response = await fetch(ROOT + path, {
    method: body ? 'POST' : 'GET',
    headers: {'x-goog-api-key': key.trim(), ...(body ? {'Content-Type':'application/json'} : {})},
    ...(body ? {body:JSON.stringify(body)} : {}), signal
  })
  const data = await response.json().catch(()=>({}))
  if (!response.ok) {
    const messages = {400:'Pedido inválido ou chave incorreta. Confira a configuração.',401:'Chave inválida ou expirada.',403:'A chave não tem acesso à API. Confira as permissões.',404:'Modelo indisponível. Escolha outro modelo em Configurações.',429:'Limite de uso atingido. Tente novamente mais tarde.',503:'Gemini temporariamente indisponível.'}
    throw new Error(messages[response.status] || `Erro do Gemini (HTTP ${response.status}).`)
  }
  return data
}
export async function listModels(key) {
  let token='', models=[]
  do {
    const data=await geminiRequest('/models?pageSize=100'+(token?'&pageToken='+encodeURIComponent(token):''),key)
    models.push(...(data.models||[]))
    token=data.nextPageToken||''
  } while(token && models.length<500)
  return models.filter(m=>m.supportedGenerationMethods?.includes('generateContent') && /^models\/gemini-/.test(m.name) && !/tts|image-generation|imagen|live|native-audio|embedding|deep-research/i.test(m.name))
    .map(m=>({id:m.name.replace(/^models\//,''),label:m.displayName||m.name}))
}
const instructions={
  flashcards:'Retorne JSON no formato {"title":"título","cards":[{"front":"pergunta","back":"resposta"}]}. Cartões claros, uma ideia por cartão.',
  quiz:'Retorne JSON no formato {"title":"título","questions":[{"text":"pergunta","options":["A","B","C","D"],"correct":0,"explanation":"justificativa"}]}. correct é índice 0-3. Distratores plausíveis, apenas uma resposta certa.',
  summary:'Retorne JSON no formato {"title":"título","text":"resumo estruturado em parágrafos, pontos-chave e exemplos"} .',
  tutor:'Retorne JSON no formato {"title":"título","text":"explicação passo a passo, exemplos e respostas às dúvidas"} . Explique, não apenas dê a resposta.'
}
const textValue=(v)=>typeof v==='string'?v.trim():''
export function validateMaterial(kind, data) {
  if(!data || typeof data!=='object') throw new Error('A IA retornou dados inválidos. Tente novamente.')
  const title=textValue(data.title)||'Material de estudo'
  if(kind==='flashcards'){
    const cards=(Array.isArray(data.cards)?data.cards:[]).map(c=>({front:textValue(c?.front),back:textValue(c?.back)})).filter(c=>c.front&&c.back).slice(0,50)
    if(!cards.length) throw new Error('A resposta não contém cartões válidos. Tente novamente.')
    return {title,cards}
  }
  if(kind==='quiz'){
    const questions=(Array.isArray(data.questions)?data.questions:[]).filter(q=>q&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4&&Array.isArray(q.options)&&q.options.length===4&&q.options.every(o=>textValue(o))&&textValue(q.text)).map(q=>({text:q.text.trim(),options:q.options.map(o=>o.trim()),correct:q.correct,explanation:textValue(q.explanation)})).slice(0,50)
    if(!questions.length) throw new Error('A resposta não contém questões válidas. Tente novamente.')
    return {title,questions}
  }
  const text=textValue(data.text)
  if(!text)throw new Error('A resposta não contém texto válido.')
  return {title,text}
}
export async function filePart(file) {
  if(file.size>8*1024*1024) throw new Error('Cada arquivo deve ter até 8 MB.')
  const mime=file.type || ({pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',ogg:'audio/ogg',aac:'audio/aac'}[file.name.split('.').pop().toLowerCase()])
  if(!mime || !/^(image\/(jpeg|png|webp|heic|heif)|audio\/|application\/pdf$)/.test(mime)) throw new Error('Use uma imagem JPEG, PNG, WEBP, HEIC, PDF ou áudio compatível.')
  const uri=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Falha ao ler arquivo.'));reader.readAsDataURL(file)})
  return {inlineData:{mimeType:mime,data:uri.split(',')[1]}}
}
export async function generateMaterial({key,model,kind,subject,topic,source,files,count,difficulty,signal}) {
  if(!model || !/^[a-zA-Z0-9._-]+$/.test(model))throw new Error('Escolha um modelo em Configurações.')
  if(files.reduce((sum,f)=>sum+f.size,0)>12*1024*1024)throw new Error('O total de arquivos deve ser de até 12 MB.')
  const parts=[{text:`Você é um tutor educacional. Responda em português brasileiro, preservando termos originais da matéria. Matéria: ${subject}. Tema: ${topic || 'conforme o material'}. Nível: ${difficulty}. Quantidade solicitada: ${count}. ${instructions[kind]} Use o material abaixo como referência se fornecido; se for insuficiente, sinalize isso sem inventar informações.\nMaterial do aluno:\n${source}`},...await Promise.all(files.map(filePart))]
  const data=await geminiRequest('/models/'+encodeURIComponent(model)+':generateContent',key,{contents:[{role:'user',parts}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:8192}},signal)
  const candidate=data.candidates?.[0]
  const raw=candidate?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('').trim()
  if(!raw)throw new Error('A IA não retornou conteúdo. Ajuste o pedido ou tente outro modelo.')
  try{return validateMaterial(kind,JSON.parse(raw.replace(/^\s*```(?:json)?\s*/i,'').replace(/\s*```\s*$/,'')))}catch(e){if(e instanceof SyntaxError)throw new Error('A IA retornou um JSON incompleto. Tente gerar menos itens.');throw e}
}
