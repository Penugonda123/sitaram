import {expect,test} from '@playwright/test';

test('mobile invitation opens, reveals its date, and accepts a guest response',async({page})=>{
  await page.goto('/');
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);
  await page.getByRole('link',{name:'Open invitation',exact:true}).click();
  await page.getByRole('button',{name:'Open invitation'}).click();
  await expect(page.getByRole('heading',{name:'Sita & Rama'})).toBeVisible();
  await expect(page.locator('.divine-art')).toHaveJSProperty('complete',true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  const canvas=page.locator('canvas').first();
  await canvas.scrollIntoViewIfNeeded();
  const box=(await canvas.boundingBox())!;
  for(const offset of [.2,.5,.8]){
    await page.mouse.move(box.x+3,box.y+box.height*offset);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width-3,box.y+box.height*offset,{steps:10});
    await page.mouse.up();
  }
  await expect(page.getByRole('button',{name:/^month$/i})).toBeDisabled();
  for(const part of ['day','year'])await page.getByRole('button',{name:'Reveal '+part}).click();
  await expect(page.locator('.reveal-ornament')).toBeVisible();
  await expect(page.getByRole('link',{name:'Google Maps'}).first()).toHaveAttribute('href',/google.com\/maps/);
  const calendar=page.waitForEvent('download');
  await page.getByRole('button',{name:'Add to calendar'}).first().click();
  expect((await calendar).suggestedFilename()).toBe('wedding.ics');
  await page.getByLabel('Guest name').fill('Anjali');
  await page.getByRole('button',{name:'Send RSVP'}).click();
  await expect(page.getByRole('status')).toHaveText('Thank you. Your RSVP has been saved.');
});

test('studio saves and previews drafts, publishes, duplicates, and unpublishes',async({page,context})=>{
  await page.goto('/admin/new');
  await page.getByLabel('Bride name').fill('Anjali');
  await page.getByLabel('Groom name').fill('Arun');
  await page.getByLabel('Invitation link slug').fill('anjali-arun');
  await page.getByRole('button',{name:'Desktop',exact:true}).click();
  await expect(page.locator('.preview-window.desktop')).toContainText('Anjali & Arun');
  await page.getByRole('button',{name:'Save draft'}).click();
  await expect(page).toHaveURL(/\/admin\/[^/]+\/edit/);
  const edit=page.url();
  const guest=await context.newPage();
  await guest.goto('/invite/anjali-arun');
  await expect(guest.getByText('This invitation is unavailable.')).toBeVisible();
  const preview=await page.getByRole('link',{name:'Preview saved'}).getAttribute('href');
  await guest.goto(preview!);
  await guest.getByRole('button',{name:'Open invitation'}).click();
  await expect(guest.getByRole('heading',{name:'Anjali & Arun'})).toBeVisible();
  await expect(guest.getByRole('button',{name:'Send RSVP'})).toHaveCount(0);
  await page.getByRole('button',{name:'Publish',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('Invitation published.');
  await guest.goto('/invite/anjali-arun');
  await guest.getByRole('button',{name:'Open invitation'}).click();
  await guest.getByLabel('Guest name').fill('Lakshmi');
  await guest.getByRole('button',{name:'Send RSVP'}).click();
  await expect(guest.getByRole('status')).toHaveText('Thank you. Your RSVP has been saved.');
  await page.getByText('Guest responses',{exact:true}).click();
  await page.getByRole('button',{name:'Load responses'}).click();
  await expect(page.getByText('Lakshmi')).toBeVisible();
  await page.getByRole('button',{name:'Duplicate',exact:true}).click();
  await expect(page).not.toHaveURL(edit);
  await expect(page.getByRole('button',{name:'Publish',exact:true})).toBeVisible();
  await page.goto(edit);
  await page.getByRole('button',{name:'Unpublish'}).click();
  await guest.reload();
  await expect(guest.getByText('This invitation is unavailable.')).toBeVisible();
});

test('local studio saves large uploads and preserves earlier drafts',async({page})=>{
  await page.goto('/admin');
  await page.evaluate(()=>{
    localStorage.setItem('sita.invites',JSON.stringify([{
      id:'legacy-draft',slug:'legacy-draft',bride:'Earlier',groom:'Draft',published:false
    }]));
  });
  await page.goto('/admin/new');
  await page.getByLabel('Bride name').fill('Large upload');
  await page.getByText('Artwork, music & theme',{exact:true}).click();
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=','base64');
  await page.getByLabel('Background image').setInputFiles({
    name:'background.png',mimeType:'image/png',buffer:Buffer.concat([png,Buffer.alloc(6*1024*1024)])
  });
  await expect(page.getByRole('status')).toContainText('Media added');
  await page.getByRole('button',{name:'Save draft'}).click();
  await expect(page).toHaveURL(/\/admin\/[^/]+\/edit/);
  await page.reload();
  await expect(page.getByLabel('Bride name')).toHaveValue('Large upload');
  await expect(page.locator('.divine-art')).toHaveAttribute('src',/^data:image\/png;base64,/);
  await page.goto('/admin');
  await expect(page.getByRole('heading',{name:'Earlier & Draft'})).toBeVisible();
});
