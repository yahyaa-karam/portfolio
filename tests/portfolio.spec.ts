import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test,expect} from '@playwright/test';

test('les études de cas s’ouvrent sans lien sans destination', async ({page,request}) => {
  await page.goto('/');
  await page.getByRole('link',{name:'Voir mes projets QA'}).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  await page.getByRole('link',{name:'Voir le bug, la correction et les tests'}).click();
  await expect(page.getByRole('heading',{name:'Même clic, deux résultats'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Journal de vérification'})).toBeVisible();
  const log = await request.get('/evidence/run-summary.txt');
  await expect(log).toBeOK();
});

test('le CV original reste un PDF et s’ouvre dans un nouvel onglet', async ({page,context,request}) => {
  const path='/assets/CV_Yahia_Karam_2026.pdf';
  const response=await request.get(path);
  await expect(response).toBeOK();
  expect((await response.body()).subarray(0,5).toString('ascii')).toBe('%PDF-');
  await context.route('**'+path,r=>r.fulfill({status:200,contentType:'text/html',body:'<title>CV</title>'}));
  await page.goto('/');
  for(const link of await page.getByRole('link',{name:'Télécharger le CV'}).all()){
    await expect(link).not.toHaveAttribute('download','');
    const [tab]=await Promise.all([page.waitForEvent('popup'),link.click()]);
    await tab.waitForURL('**'+path);
    await expect(page).toHaveURL(/:4185\/$/);
    await tab.close();
  }
});

test('le contact est accessible sur mobile sans défilement horizontal', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('navigation',{name:'Navigation principale'}).getByRole('link',{name:'Contact'}).click();
  await expect(page).toHaveURL(/#contact$/);
  const email = page.getByRole('link',{name:'M’envoyer un e-mail'});
  await expect(email).toBeInViewport();
  await expect(email).toHaveAttribute('href','mailto:yahia.karam@outlook.com');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('le clavier permet d’accéder directement au contenu', async ({page}) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Aller au contenu'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await expect(page.locator('main')).toBeFocused();
});

test('la photo originale est servie sans modification', async ({page,request}) => {
  await page.goto('/');
  const portrait = page.getByRole('img',{name:'Yahia Karam',exact:true});
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveJSProperty('naturalWidth',1086);
  const res = await request.get('/assets/profile-2026.png');
  await expect(res).toBeOK();
  expect(createHash('sha256').update(await res.body()).digest('hex')).toBe('ad138c9917a1f6cfc60c554d358276f52b2095b0c212ca20a7dc5a1864e09ecf');
});

test('la fiche de l’agent présente trois scénarios consultables', async ({page}) => {
  await page.goto('/');
  await expect(page.getByText('Tests automatisés d’un helpdesk',{exact:true})).toHaveCount(0);
  await page.getByRole('link',{name:'Voir les scénarios automatisés'}).click();
  await expect(page).toHaveURL(/agent-candidature\.html$/);
  await expect(page.getByRole('heading',{name:'Agent de recherche d’emploi.'})).toBeVisible();
  const flow=page.getByRole('list',{name:'Étapes de l’agent'});
  await expect(flow.getByRole('listitem')).toHaveCount(3);
  await expect(flow.getByText('Préparer',{exact:true})).toBeVisible();
  const tests=page.getByRole('region',{name:'Scénarios automatisés'});
  await expect(tests.locator('details')).toHaveCount(3);
  for (const [title,text] of [
    ['Expérience souhaitée ou exigée ?','ne déclenche pas à elle seule un rejet'],
    ['La même offre arrive de deux sources','aucun doublon n’est créé'],
    ['Prévisualiser des offres sans les enregistrer','sans ajouter d’offre à la base'],
  ]) {
    await tests.getByText(title,{exact:true}).click();
    await expect(tests.getByText(text,{exact:false})).toBeVisible();
  }
  await page.getByRole('link',{name:'Retour aux projets'}).click();
  await expect(page).toHaveURL(/#work$/);
});

for (const {label, width, height} of [
  {label: 'ordinateur', width: 1440, height: 900},
  {label: 'mobile', width: 390, height: 844}
]) {
  test(`Retour en haut remonte réellement la page sur ${label}`, async ({page}) => {
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang','fr');
    const link=page.getByRole('link',{name:'Retour en haut'});
    await link.scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
    await link.click();
    await expect(page).toHaveURL(/#top$/);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('#hero-title')).toBeInViewport();
  });
}

for (const {label,width,height} of [
  {label:'ordinateur',width:1440,height:900},
  {label:'mobile',width:390,height:844},
]) {
  test(`la démonstration avant/après fonctionne sur ${label}`, async ({page}) => {
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/evidence/portfolio-qa.html');
    const instructions=page.locator('details.bug-details');
    await expect(instructions).not.toHaveAttribute('open','');
    await instructions.getByText('Comment reproduire le bug et vérifier la correction',{exact:true}).click();
    await expect(instructions).toHaveAttribute('open','');
    const before=page.frameLocator('iframe[title^="Avant"]');
    const after=page.frameLocator('iframe[title^="Après"]');
    const beforeButton=before.getByRole('link',{name:'Voir le projet'});
    const afterButton=after.getByRole('link',{name:'Voir le projet'});
    await expect(beforeButton).toBeVisible();
    await expect(afterButton).toBeVisible();
    await expect(before.getByRole('heading',{name:'Le lien revient en haut'})).not.toBeInViewport();
    await expect(after.getByRole('heading',{name:'Détails de MedScan'})).not.toBeInViewport();

    await beforeButton.click();
    const beforeFrame=page.frames().find(f=>f.url().includes('demo-avant.html'))!;
    await expect.poll(()=>beforeFrame.evaluate(()=>scrollY)).toBe(0);
    await expect(before.getByRole('heading',{name:'Le lien revient en haut'})).toBeInViewport();
    await expect(before.getByRole('heading',{name:'Détails de MedScan'})).toHaveCount(0);
    await expect(page).toHaveURL(/portfolio-qa\.html$/);

    await afterButton.click();
    await expect(after.getByRole('heading',{name:'Détails de MedScan'})).toBeInViewport();
    await expect(page).toHaveURL(/portfolio-qa\.html$/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await after.getByRole('link',{name:'Lire la fiche complète'}).click();
    await expect(page).toHaveURL(/projets\.html#medscan$/);
    await expect(page.locator('#medscan').getByRole('heading',{name:'MedScan'})).toBeInViewport();
  });
}

test('les cinq cartes restaurées ouvrent chacune la bonne fiche', async ({page}) => {
  await page.goto('/');
  await page.getByRole('link',{name:'Voir les autres projets'}).click();
  await expect(page).toHaveURL(/#autres-projets$/);
  const gallery=page.getByRole('region',{name:'Mes autres projets.'});
  const cases=[
    ['MedScan','medscan'],['DigiCard','digicard'],['ScrumFlow','scrumflow'],
    ['Application e-commerce','ecommerce'],['Dossiers médicaux électroniques','dossiers'],
  ];
  await expect(gallery.getByRole('link',{name:/Voir le projet/})).toHaveCount(5);
  for (const [project,id] of cases) {
    await page.goto('/#autres-projets');
    await gallery.getByRole('link',{name:'Voir le projet '+project,exact:true}).click();
    await expect(page).toHaveURL(new RegExp('projets\\.html#'+id+'$'));
    const detail=page.locator('#'+id);
    await expect(detail.getByRole('heading',{name:project,exact:true})).toBeInViewport();
    await expect(detail.locator('.tags span').first()).toBeVisible();
    await expect(page.getByRole('link',{name:'Retour aux projets'})).toHaveAttribute('href','../index.html#autres-projets');
  }
});


test('les trois boutons de contact restent sur la même ligne',async ({page})=>{
  await page.goto('/#contact');
  const row=page.locator('.contact-actions');
  await expect(row.getByRole('link')).toHaveCount(3);
  for(const width of [320,360,390,411,480,620,768,836,1024,1440]){
    await page.setViewportSize({width,height:900});
    const metrics=await row.getByRole('link').evaluateAll(links=>links.map(link=>{
      const {top,left,right}=link.getBoundingClientRect();
      return {top,left,right};
    }));
    expect(new Set(metrics.map(i=>Math.round(i.top))).size).toBe(1);
    expect(metrics[0].left).toBeGreaterThanOrEqual(0);
    expect(metrics.at(-1)!.right).toBeLessThanOrEqual(width);
  }
});

test('le lien MedScan ouvre GitHub dans un nouvel onglet',async ({page,context})=>{
  const href='https://github.com/yahyaa-karam/Medeco-Backend';
  await context.route(href,r=>r.fulfill({status:200,contentType:'text/html',body:'<title>MedScan</title>'}));
  await page.goto('/evidence/projets.html#medscan');
  const link=page.getByRole('link',{name:'Voir le code du backend sur GitHub',exact:false});
  await expect(link).toHaveAttribute('href',href);
  const [tab]=await Promise.all([page.waitForEvent('popup'),link.click()]);
  await tab.waitForURL(href);
  await expect(page).toHaveURL(/projets\.html#medscan$/);
  await tab.close();
});


test('un seul Retour après la démo revient à la section Projets',async ({page})=>{
  await page.goto('/#work');
  await page.getByRole('link',{name:'Voir le bug, la correction et les tests'}).click();
  const originalHistory=await page.evaluate(()=>history.length);
  await page.locator('details.bug-details summary').click();
  const before=page.frameLocator('iframe[title^="Avant"]');
  const after=page.frameLocator('iframe[title^="Après"]');
  await before.getByRole('link',{name:'Voir le projet'}).click();
  await expect(before.getByRole('heading',{name:'Le lien revient en haut'})).toBeInViewport();
  await before.getByRole('link',{name:'Réessayer'}).click();
  await before.getByRole('link',{name:'Voir le projet'}).click();
  await after.getByRole('link',{name:'Voir le projet'}).click();
  await expect(after.getByRole('heading',{name:'Détails de MedScan'})).toBeInViewport();
  expect(await page.evaluate(()=>history.length)).toBe(originalHistory);
  await page.goBack();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.getByRole('heading',{name:'Mes projets QA.'})).toBeInViewport();
});

test('LinkedIn s’ouvre dans un nouvel onglet sans quitter le portfolio',async ({page,context})=>{
  const href='https://www.linkedin.com/in/yahia-karam/';
  await context.route(href,r=>r.fulfill({status:200,contentType:'text/html',body:'<title>LinkedIn</title>'}));
  await page.goto('/#contact');
  const [tab]=await Promise.all([page.waitForEvent('popup'),page.getByRole('link',{name:'LinkedIn',exact:true}).click()]);
  await tab.waitForURL(href);
  await expect(page).toHaveURL(/#contact$/);
  await tab.close();
});

test('les compétences sont accessibles et lisibles sur ordinateur et mobile',async ({page})=>{
  for(const width of [320,390,621,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    const link=page.getByRole('navigation',{name:'Navigation principale'}).getByRole('link',{name:'Compétences'});
    await link.click();
    await expect(page).toHaveURL(/#competences$/);
    const section=page.getByRole('region',{name:'Compétences.'});
    for(const name of ['QA et automatisation','Développement','Qualités professionnelles']){
      await expect(section.getByRole('heading',{name,exact:true})).toBeVisible();
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
