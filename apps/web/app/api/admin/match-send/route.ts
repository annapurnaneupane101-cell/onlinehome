import { NextResponse, NextRequest } from "next/server";
import { Pool } from "pg";
import nodemailer from "nodemailer";
import { ProxyAgent, type Dispatcher } from "undici";

/* ------------------------------- RUNTIME/CONFIG ---------------------------- */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CRON_TOKEN = process.env.CRON_TOKEN || "";

const RADIUS_M = 500;
const EMAIL_CAP = 10;
const SMS_CAP = 5;

const FIXIE_FALLBACK = process.env.FIXIE_URL || "";

const pool = new Pool({
  connectionString: process.env.POSTGRES_URL,
  ssl: { rejectUnauthorized: false },
});

/* --------------------------------- Helpers -------------------------------- */

function json(res: any, status = 200) {
  return new NextResponse(JSON.stringify(res), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function maskEmail(e?: string | null) {
  if (!e) return "";
  const [u, d] = String(e).split("@");
  if (!d) return String(e);
  const safeUser =
    u.length <= 2 ? u[0] + "*" : u[0] + "*".repeat(Math.max(1, u.length - 2)) + u[u.length - 1];
  return `${safeUser}@${d}`;
}

function maskPhone(p?: string | null) {
  if (!p) return "";
  const digits = String(p).replace(/\D/g, "");
  if (digits.length <= 4) return "*".repeat(digits.length);
  return digits.slice(0, 2) + "*".repeat(Math.max(0, digits.length - 4)) + digits.slice(-2);
}

function formatPrice(price: number): string {
  if (!price) return "0";
  return price.toLocaleString('en-NP');
}

async function fetchWithProxy(input: string, init: any = {}, dispatcher?: Dispatcher) {
  return (fetch as any)(input, { ...init, dispatcher });
}

async function getEgressIP(dispatcher?: Dispatcher) {
  try {
    const r = await fetchWithProxy("https://api.ipify.org?format=json", {
      headers: { accept: "application/json" },
      cache: "no-store",
    }, dispatcher);
    const t = await r.text();
    try {
      return { ok: true, text: t, json: JSON.parse(t) };
    } catch {
      return { ok: true, text: t };
    }
  } catch (e: any) {
    return { ok: false, error: String(e?.message || e) };
  }
}

const UUID_FROM_TEXT_SQL = (txtExpr: string) => `(
  (substr(md5(${txtExpr}),1,8) || '-' ||
   substr(md5(${txtExpr}),9,4) || '-' ||
   substr(md5(${txtExpr}),13,4) || '-' ||
   substr(md5(${txtExpr}),17,4) || '-' ||
   substr(md5(${txtExpr}),21,12)
  )::uuid
)`;

/* ---------------------------------- Email --------------------------------- */

async function sendEmailSMTP(to: string, subject: string, html: string) {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port: Number(process.env.EMAIL_SERVER_PORT || 465),
      secure: String(process.env.EMAIL_SERVER_SECURE || "true") === "true",
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
    });

    const fromName = process.env.EMAIL_FROM_NAME || "Online Home Nepal";
    const fromAddr = process.env.EMAIL_FROM_ADDRESS || process.env.EMAIL_SERVER_USER!;

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddr}>`,
      to,
      subject,
      html,
    });

    return { ok: true as const, id: info.messageId };
  } catch (e: any) {
    return { ok: false as const, error: String(e?.message || e) };
  }
}

/* ----------------------------------- SMS ---------------------------------- */

async function sendSparrowSMS(to: string, text: string, dispatcher?: Dispatcher) {
  const url = process.env.SPARROW_URL || "https://api.sparrowsms.com/v2/sms/";
  const token = process.env.SPARROW_TOKEN || process.env.SPARROW_SMS_TOKEN;
  const rawFrom = process.env.SPARROW_FROM || "";
  const from = rawFrom.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11);

  if (!url || !token || !from) {
    return { ok: false as const, status: 0, error: "Missing SPARROW_URL/SPARROW_TOKEN/SPARROW_FROM" };
  }

  try {
    const body = new URLSearchParams({ token, from, to, text });

    const res = await fetchWithProxy(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    }, dispatcher);

    const respText = await res.text();
    if (!res.ok) return { ok: false as const, status: res.status, error: respText.slice(0, 400) };

    if (/invalid\s*ip\s*address/i.test(respText)) {
      return { ok: false as const, status: res.status, error: respText.slice(0, 400) };
    }
    return { ok: true as const, status: res.status };
  } catch (e: any) {
    return { ok: false as const, status: 0, error: String(e?.message || e) };
  }
}

// function composeSms(listingUrl: string, address: string, price: string, distance: string, propertyType: string) {
//   const msg = `🏠 ${propertyType} - ${distance} away
// 📍 ${address}
// 💰 Rs. ${price}
// 🔗 ${listingUrl}`;
//   return msg.slice(0, 160);
// }
function composeSms(listingUrl: string, websiteUrl: string) {
  let msg = `Matched property: ${listingUrl} More: ${websiteUrl}`;
  if (msg.length > 155) msg = msg.slice(0, 155);
  return msg;
}
/* -------------------------------- Email Template -------------------------------- */

function generateEmailHTML(
  firstName: string,
  address: string,
  propertyType: string,
  price: number,
  distance: string,
  listingUrl: string,
  whatsappLink: string,
  propertyImages: string[],
  requestLocation: string,
  matchPercentage: number = 85
): string {
  const mainImage = propertyImages[0] || '';
  const image2 = propertyImages[1] || '';
  const image3 = propertyImages[2] || '';
  const priceFormatted = formatPrice(price);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Property Match</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f4;font-family:Arial,sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f4;padding:20px 0;">
<tr>
<td align="center">

<table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;">

<!-- Header -->
<tr>
<td style="background-color:#6366f1;padding:25px;text-align:center;border-radius:8px 8px 0 0;">
<h1 style="color:#ffffff;margin:0;font-size:24px;">🏠 Property Match Found!</h1>
<p style="color:#e0e7ff;margin:10px 0 0 0;font-size:14px;">Hi ${firstName}, we found a property for you</p>
</td>
</tr>

<!-- Distance & Score -->
<tr>
<td style="padding:20px;">
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td width="48%" style="background-color:#ecfdf5;padding:15px;text-align:center;border-radius:8px;border:2px solid #10b981;">
<p style="margin:0;font-size:11px;color:#666;">DISTANCE</p>
<p style="margin:5px 0;font-size:22px;font-weight:bold;color:#10b981;">📍 ${distance}</p>
<p style="margin:0;font-size:11px;color:#666;">from your location</p>
</td>
<td width="4%"></td>
<td width="48%" style="background-color:#eef2ff;padding:15px;text-align:center;border-radius:8px;border:2px solid #6366f1;">
<p style="margin:0;font-size:11px;color:#666;">MATCH</p>
<p style="margin:5px 0;font-size:22px;font-weight:bold;color:#6366f1;">⭐ ${matchPercentage}%</p>
<p style="margin:0;font-size:11px;color:#666;">compatibility</p>
</td>
</tr>
</table>
</td>
</tr>

${mainImage ? `
<!-- Main Image -->
<tr>
<td style="padding:0 20px;">
<img src="${mainImage}" width="560" height="300" alt="Property" style="width:100%;max-width:560px;height:auto;border-radius:8px;display:block;">
</td>
</tr>
` : ''}

${(image2 || image3) ? `
<!-- More Images -->
<tr>
<td style="padding:10px 20px;">
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
${image2 ? `<td width="49%"><img src="${image2}" width="270" height="120" alt="Image" style="width:100%;height:auto;border-radius:6px;display:block;"></td>` : ''}
${image2 && image3 ? `<td width="2%"></td>` : ''}
${image3 ? `<td width="49%"><img src="${image3}" width="270" height="120" alt="Image" style="width:100%;height:auto;border-radius:6px;display:block;"></td>` : ''}
</tr>
</table>
</td>
</tr>
` : ''}

<!-- Property Info -->
<tr>
<td style="padding:20px;">
<h2 style="margin:0 0 5px 0;font-size:20px;color:#1f2937;">${propertyType} for Rent</h2>
<p style="margin:0 0 15px 0;font-size:13px;color:#6b7280;">📍 ${address}</p>

<!-- Price -->
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#10b981;border-radius:8px;margin-bottom:15px;">
<tr>
<td style="padding:20px;text-align:center;">
<p style="margin:0;font-size:12px;color:#d1fae5;">PRICE</p>
<p style="margin:5px 0;font-size:32px;font-weight:bold;color:#ffffff;">Rs. ${priceFormatted}</p>
<p style="margin:0;font-size:12px;color:#d1fae5;">per month</p>
</td>
</tr>
</table>

<!-- Features -->
<table width="100%" cellpadding="0" cellspacing="5">
<tr>
<td style="background-color:#f3f4f6;padding:12px;text-align:center;border-radius:6px;">
<span style="font-size:18px;">🏠</span><br>
<span style="font-size:11px;color:#888;">Type</span><br>
<strong style="font-size:13px;">${propertyType}</strong>
</td>
<td style="background-color:#f3f4f6;padding:12px;text-align:center;border-radius:6px;">
<span style="font-size:18px;">📍</span><br>
<span style="font-size:11px;color:#888;">Distance</span><br>
<strong style="font-size:13px;">${distance}</strong>
</td>
<td style="background-color:#f3f4f6;padding:12px;text-align:center;border-radius:6px;">
<span style="font-size:18px;">💰</span><br>
<span style="font-size:11px;color:#888;">Price</span><br>
<strong style="font-size:13px;">Rs. ${priceFormatted}</strong>
</td>
</tr>
</table>
</td>
</tr>

<!-- Buttons -->
<tr>
<td style="padding:0 20px 15px 20px;">
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td style="background-color:#6366f1;border-radius:6px;text-align:center;">
<a href="${listingUrl}" style="display:block;padding:14px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;">🔍 View Full Details</a>
</td>
</tr>
</table>
</td>
</tr>

<tr>
<td style="padding:0 20px 20px 20px;">
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td width="48%" style="background-color:#25d366;border-radius:6px;text-align:center;">
<a href="${whatsappLink}" style="display:block;padding:12px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:13px;">💬 WhatsApp</a>
</td>
<td width="4%"></td>
<td width="48%" style="background-color:#3b82f6;border-radius:6px;text-align:center;">
<a href="https://www.facebook.com/roomfinder100" style="display:block;padding:12px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:13px;">👍 Facebook</a>
</td>
</tr>
</table>
</td>
</tr>

<!-- Footer -->
<tr>
<td style="background-color:#f9fafb;padding:20px;text-align:center;border-radius:0 0 8px 8px;">
<p style="margin:0 0 10px 0;font-size:13px;color:#6b7280;">
<a href="https://www.facebook.com/roomfinder100" style="color:#3b5998;text-decoration:none;">Facebook</a> &nbsp;|&nbsp;
<a href="https://www.instagram.com/onlinehomenepal" style="color:#e1306c;text-decoration:none;">Instagram</a> &nbsp;|&nbsp;
<a href="https://www.youtube.com/@onlinehomenepal" style="color:#ff0000;text-decoration:none;">YouTube</a>
</p>
<table cellpadding="0" cellspacing="0" align="center">
<tr>
<td style="background-color:#ff5722;border-radius:6px;">
<a href="https://onlinehomenepal.com" style="display:block;padding:10px 25px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:13px;">🌐 OnlineHomeNepal.com</a>
</td>
</tr>
</table>
<p style="margin:15px 0 0 0;font-size:11px;color:#9ca3af;">
You requested: ${propertyType} in ${requestLocation}<br>
Max 10 emails &amp; 5 SMS will be sent
</p>
</td>
</tr>

</table>

</td>
</tr>
</table>

</body>
</html>`;
}

/* ----------------------------------- API ---------------------------------- */

type Attempt = {
  to: string;
  ok: boolean;
  error?: string;
  status?: number;
  request_id: string;
  listing_id: number;
  channel: "email" | "sms";
};

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const isCron = url.searchParams.get("cron") === "1" || req.headers.get("x-cron") === "1";
  const token = req.headers.get("x-cron-token") || url.searchParams.get("token") || "";

  // Health check
  if (url.searchParams.get("ping") === "1") {
    const proxyUrl = process.env.HTTPS_PROXY || process.env.FIXIE_URL || FIXIE_FALLBACK;
    const dispatcher = proxyUrl ? new ProxyAgent(proxyUrl) : undefined;
    const egress = await getEgressIP(dispatcher);
    return json({
      ok: true,
      env: {
        vercel: !!process.env.VERCEL,
        hasDbUrl: !!process.env.POSTGRES_URL,
        hasMail: !!process.env.EMAIL_SERVER_HOST && !!process.env.EMAIL_SERVER_USER,
        hasSparrow: !!(process.env.SPARROW_TOKEN || process.env.SPARROW_SMS_TOKEN) && !!process.env.SPARROW_FROM,
        proxy: proxyUrl ? new URL(proxyUrl).host : null,
      },
      egress,
    });
  }

  if (isCron && (!CRON_TOKEN || token !== CRON_TOKEN)) {
    return json({ ok: false, error: "Unauthorized cron" }, 401);
  }

  const proxyUrl = process.env.HTTPS_PROXY || process.env.FIXIE_URL || FIXIE_FALLBACK;
  const dispatcher = proxyUrl ? new ProxyAgent(proxyUrl) : undefined;

  let client;
  try {
    client = await pool.connect();
  } catch (e: any) {
    return json({ ok: false, error: `DB connect failed: ${e?.message || e}` }, 500);
  }

  const attempts: Attempt[] = [];
  let sentEmails = 0;
  let sentSms = 0;

  try {
    const lUuid = UUID_FROM_TEXT_SQL(`'listing:' || l.id::text`);
    const sql = `
      with req as (
        select
          r.id as request_id,
          r.full_name,
          r.email, r.phone,
          r.property_type, r.location,
          r.coordinates as req_coords,
          r."emailCount", r."messageCount", r.lastlistingsent,
          case
            when r.coordinates is not null and r.coordinates ~ '^[0-9 .\\-]+,[0-9 .\\-]+$'
              then split_part(r.coordinates, ',', 1)::float
            when r.coordinates is not null and r.coordinates ~ '^\\s*\\{'
              then (r.coordinates::json->>'lat')::float
            else null
          end as req_lat,
          case
            when r.coordinates is not null and r.coordinates ~ '^[0-9 .\\-]+,[0-9 .\\-]+$'
              then split_part(r.coordinates, ',', 2)::float
            when r.coordinates is not null and r.coordinates ~ '^\\s*\\{'
              then (r.coordinates::json->>'lng')::float
            else null
          end as req_lng
        from public.property_requests r
        where r."hasPaid" in ('yes','partial')
          and coalesce(r.status,'pending')='pending'
          and (coalesce(r."emailCount",0) < $1 or coalesce(r."messageCount",0) < $2)
      ),
      cand as (
        select
          req.*,
          l.id as listing_id,
          l.post_title,
          l.full_address,
          l.price,
          l."propertyType",
          case when l.coordinates::text like '%"lat"%' then (l.coordinates::json->>'lat')::float end as l_lat,
          case when l.coordinates::text like '%"lng"%' then (l.coordinates::json->>'lng')::float end as l_lng,
          ${lUuid} as listing_uuid
        from req
        join public.listing l
          on l.active is true
         and coalesce(l.sold,false) = false
         and coalesce(l.admin_status,'Pending') <> 'Rejected'
         and (req.property_type is null or l."propertyType" = req.property_type)
         and (req.lastlistingsent is null or req.lastlistingsent <> ${lUuid})
      ),
      dist as (
        select *,
          2*6371000*asin(
            sqrt(
              pow(sin(radians((l_lat-req_lat)/2)),2) +
              cos(radians(req_lat))*cos(radians(l_lat))*pow(sin(radians((l_lng-req_lng)/2)),2)
            )
          ) as distance_m
        from cand
        where req_lat is not null and req_lng is not null and l_lat is not null and l_lng is not null
      ),
      within as ( select * from dist where distance_m <= $3 )
      select distinct on (request_id)
        request_id, full_name, email, phone, location, listing_id, post_title,
        full_address, price, distance_m, "propertyType", property_type
      from within
      order by request_id, distance_m asc
    `;

    const { rows: matches } = await client.query(sql, [EMAIL_CAP, SMS_CAP, RADIUS_M]);

    const perRequest: any[] = [];

    for (const m of matches as any[]) {
      const { rows: [reqRow] } = await client.query(
        `select "emailCount","messageCount" from public.property_requests where id=$1`,
        [m.request_id]
      );
      const emailCount = Number(reqRow?.emailCount ?? 0);
      const messageCount = Number(reqRow?.messageCount ?? 0);
      if (emailCount >= EMAIL_CAP && messageCount >= SMS_CAP) continue;

      const addr = m.full_address ?? m.location ?? "";
      const priceTxt = m.price != null ? formatPrice(Math.round(m.price)) : "0";
      const typeTxt = m.propertyType ?? "House";
      const distTxt = typeof m.distance_m === "number" ? `${Math.round(m.distance_m)} m` : "—";
      const firstName = (m.full_name || "").split(" ")[0] || "there";
      const requestLocation = m.location || "your area";

      const websiteUrl = (process.env.WEBSITE_URL || process.env.NEXT_PUBLIC_DOMAIN_URL || "https://www.onlinehome.com.np").replace(/\/$/, "");
      const listingUrl = `${websiteUrl}/view-listing/${String(m.listing_id)}`;
      
      const whatsappLink = `https://wa.me/977${m.phone}?text=${encodeURIComponent(
        `नमस्कार,\n\nम यो घरको बारेमा जानकारी लिन चाहन्छु:\n${listingUrl}\n\nकृपया थप जानकारी दिनुहोस् वा भेटको समय मिलाइदिनुहोस्।`
      )}`;

      // Fetch listing images
      let propertyImages: string[] = [];
      try {
        const { rows: images } = await client.query(
          `SELECT url FROM public."listingImages" WHERE listing_id = $1 ORDER BY id ASC LIMIT 4`,
          [m.listing_id]
        );
        propertyImages = images.map((img: any) => img.url).filter(Boolean);
      } catch (imgErr) {
        console.error("Error fetching images:", imgErr);
      }

      // ---------------- EMAIL ----------------
      let emailRes: any = { ok: false, error: "skipped" };
      if (m.email && emailCount < EMAIL_CAP) {
        const emailSubject = `🏠 Property Found ${distTxt} from ${requestLocation} - Rs. ${priceTxt}`;
        
        const emailHtml = generateEmailHTML(
          firstName,
          addr,
          typeTxt,
          m.price || 0,
          distTxt,
          listingUrl,
          whatsappLink,
          propertyImages,
          requestLocation,
          85
        );

        emailRes = await sendEmailSMTP(m.email, emailSubject, emailHtml);

        if (emailRes.ok) {
          sentEmails++;
          await client.query(
            `update public.property_requests
             set "emailCount"=coalesce("emailCount",0)+1,
                 lastlistingsent=${UUID_FROM_TEXT_SQL(`'listing:' || $1::text`)}
             where id=$2`,
            [m.listing_id, m.request_id]
          );
        }
      }

      // ---------------- SMS ----------------
      let smsRes: any = { ok: false, error: "skipped" };
      if (m.phone && messageCount < SMS_CAP) {
        const to = m.phone;
        const smsText = composeSms(listingUrl, websiteUrl);
        smsRes = await sendSparrowSMS(to, smsText, dispatcher);

        if (smsRes.ok) {
          sentSms++;
          await client.query(
            `update public.property_requests
             set "messageCount"=coalesce("messageCount",0)+1,
                 lastlistingsent=${UUID_FROM_TEXT_SQL(`'listing:' || $1::text`)}
             where id=$2`,
            [m.listing_id, m.request_id]
          );
        }
      }

      attempts.push(
        ...(m.email ? [{ to: m.email, ok: !!emailRes.ok, error: emailRes.error, request_id: m.request_id, listing_id: m.listing_id, channel: "email" as const }] : []),
        ...(m.phone ? [{ to: m.phone, ok: !!smsRes.ok, error: smsRes.error, status: smsRes.status, request_id: m.request_id, listing_id: m.listing_id, channel: "sms" as const }] : []),
      );

      perRequest.push({
        request_id: m.request_id,
        listing_id: m.listing_id,
        name: m.full_name,
        emailAddress: m.email,
        phoneNumber: m.phone,
        address: addr,
        distance_m: Math.round(Number(m.distance_m ?? 0)),
        emailStatus: { attempted: !!m.email, ok: !!emailRes?.ok, error: emailRes?.error },
        smsStatus: { attempted: !!m.phone, ok: !!smsRes?.ok, error: smsRes?.error, status: smsRes?.status },
        type: typeTxt,
        price: `Rs. ${priceTxt}`,
        dist: distTxt,
        url: listingUrl,
        images: propertyImages.length,
      });
    }

    // Build summary
    const emailAttempts = attempts.filter(a => a.channel === "email");
    const smsAttempts = attempts.filter(a => a.channel === "sms");
    const emailSuccess = emailAttempts.filter(a => a.ok);
    const emailFailed = emailAttempts.filter(a => !a.ok);
    const smsSuccess = smsAttempts.filter(a => a.ok);
    const smsFailed = smsAttempts.filter(a => !a.ok);
    const sample = <T,>(arr: T[], n = 5) => arr.slice(0, n);

    const proxyInfoHost = proxyUrl ? new URL(proxyUrl).host : null;
    const egressCheck = await getEgressIP(dispatcher);

    return json({
      ok: true,
      mode: isCron ? "cron" : "manual",
      date: new Date().toISOString(),
      proxyUsed: !!proxyUrl,
      proxyUrlHost: proxyInfoHost,
      egressIpCheck: egressCheck,
      matches: perRequest.length,
      totals: { emailsSent: sentEmails, smsSent: sentSms },
      email: {
        attempted: emailAttempts.length,
        successCount: emailSuccess.length,
        failCount: emailFailed.length,
        successTo: sample(emailSuccess).map(a => maskEmail(a.to)),
        failed: sample(emailFailed).map(a => ({ to: maskEmail(a.to), error: a.error ?? "unknown" })),
      },
      sms: {
        attempted: smsAttempts.length,
        successCount: smsSuccess.length,
        failCount: smsFailed.length,
        successTo: sample(smsSuccess).map(a => maskPhone(a.to)),
        failed: sample(smsFailed).map(a => ({ to: maskPhone(a.to), error: a.error ?? "unknown" })),
      },
      attempts,
      details: perRequest,
    });

  } catch (e: any) {
    return json({ ok: false, error: String(e?.message || e) }, 500);
  } finally {
    try { client?.release(); } catch {}
  }
}