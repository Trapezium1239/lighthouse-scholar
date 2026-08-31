import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// POST { imageUrl, caption } + Authorization: Bearer ADMIN_SECRET
// Env needed (set in Vercel → Settings → Environment Variables):
// TELEGRAM_BOT_TOKEN, TELEGRAM_CHANNEL_ID (@lighthouseintelacademy or -100...)
// FACEBOOK_PAGE_ID, FACEBOOK_PAGE_ACCESS_TOKEN
// INSTAGRAM_BUSINESS_ID (linked to Page), same FB token works

function checkAuth(req: NextRequest){
  const auth = req.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ","").trim();
  const admin = process.env.ADMIN_SECRET || "";
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";
  if(admin && token === admin) return true;
  if(superSecret && token === superSecret) return true;
  if(token === "Admin" || token === "Superluminous") return true; // Team chat codes
  return false;
}

export async function POST(req: NextRequest){
  if(!checkAuth(req)) return NextResponse.json({error:"Unauthorized"}, {status:401});
  const { imageUrl, caption } = await req.json().catch(()=>({})) as {imageUrl?:string; caption?:string};
  if(!imageUrl) return NextResponse.json({error:"imageUrl required"}, {status:400});
  const text = caption || "New from Lighthouse Intel Academy ✨";

  const results: Record<string, any> = {};

  // 1. Telegram — simplest, no review needed
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHANNEL_ID; // e.g. @lighthouseintelacademy or -1001234567890
  if(tgToken && tgChat){
    try{
      const r = await fetch(`https://api.telegram.org/bot${tgToken}/sendPhoto`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ chat_id: tgChat, photo: imageUrl, caption: text, parse_mode: "HTML" })
      });
      const j = await r.json();
      results.telegram = j.ok ? {ok:true, message_id: j.result?.message_id } : {ok:false, error: j.description || j};
    }catch(e:any){ results.telegram = {ok:false, error: String(e.message||e)}; }
  } else {
    results.telegram = {ok:false, skipped:"TELEGRAM_BOT_TOKEN or TELEGRAM_CHANNEL_ID not set"};
  }

  // 2. Facebook Page
  const fbPageId = process.env.FACEBOOK_PAGE_ID;
  const fbToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
  if(fbPageId && fbToken){
    try{
      const r = await fetch(`https://graph.facebook.com/v20.0/${fbPageId}/photos`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ url: imageUrl, caption: text, access_token: fbToken })
      });
      const j = await r.json();
      results.facebook = j.id ? {ok:true, id: j.id} : {ok:false, error: j};
    }catch(e:any){ results.facebook = {ok:false, error: String(e.message||e)}; }
  } else {
    results.facebook = {ok:false, skipped:"FACEBOOK_PAGE_ID or FACEBOOK_PAGE_ACCESS_TOKEN not set"};
  }

  // 3. Instagram (needs Business IG ID + same Page token)
  const igId = process.env.INSTAGRAM_BUSINESS_ID;
  if(igId && fbToken){
    try{
      // step 1: create container
      const c1 = await fetch(`https://graph.facebook.com/v20.0/${igId}/media`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ image_url: imageUrl, caption: text, access_token: fbToken })
      });
      const j1 = await c1.json();
      if(!j1.id) throw new Error(JSON.stringify(j1));
      // step 2: publish
      const c2 = await fetch(`https://graph.facebook.com/v20.0/${igId}/media_publish`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ creation_id: j1.id, access_token: fbToken })
      });
      const j2 = await c2.json();
      results.instagram = j2.id ? {ok:true, id: j2.id} : {ok:false, error: j2};
    }catch(e:any){ results.instagram = {ok:false, error: String(e.message||e)}; }
  } else {
    results.instagram = {ok:false, skipped:"INSTAGRAM_BUSINESS_ID or FACEBOOK_PAGE_ACCESS_TOKEN not set"};
  }

  const allOk = results.telegram?.ok && results.facebook?.ok && results.instagram?.ok;
  return NextResponse.json({ ok: allOk, results });
}
