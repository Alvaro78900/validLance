// Prepara la app en un navegador de pruebas: salta bienvenida, perfil de Astro y selector de modelo.
export async function prep(p, edu) {
  if (edu) await p.addInitScript(v => { try { localStorage.setItem('lv_orion_edu_v1', v) } catch {} }, edu);
  await p.goto('http://localhost:8765/index.html');
  await p.waitForTimeout(2000);
  // con v3 cargado, espera a que sus capas y la capa educativa exterior estén puestas
  await p.waitForFunction(()=>!(window.LV&&LV.orionAgent&&LV.orionAgent.__base) || (LV.orionAgent.__v3core && (!LV.orionEdu || LV.orionAgent.run.__oeExterior)), null, {timeout:30000});
  await p.evaluate(() => { try { LV.splash && LV.splash.skip() } catch {} });
  await p.waitForTimeout(1200);
  // conversación inicial con Astro (v3): se salta como haría la persona con «Saltar e ir al Centro»
  await p.evaluate(() => { const b = document.querySelector('#v3-astro [data-h="skip"]'); b && b.click(); });
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('#pf button, #pf a')].find(x => /Saltar/.test(x.textContent)); b && b.click();
  });
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    try { LV.model.needs = () => false } catch {}
    const b = [...document.querySelectorAll('button')].find(x => /Continuar con este modelo/.test(x.textContent));
    if (b) { let n = b; while (n.parentElement && n.parentElement !== document.body) n = n.parentElement; n.hidden = true; n.setAttribute('inert', ''); }
  });
}
