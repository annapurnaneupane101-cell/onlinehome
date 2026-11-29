import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error('Supabase admin environment variables are not configured');
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

function getTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASS,
    },
  });
}

// Fixed email sending function
const sendEmail = async (to: string, subject: string, html: string) => {
  const transporter = getTransporter();
  const mailOptions = {
    from: `"Online Home Nepal" <${process.env.GMAIL_USER}>`,
    to: to,
    subject: subject,
    html: html,
    headers: {
      'Content-Type': 'text/html; charset=UTF-8',
    },
  };
  
  const result = await transporter.sendMail(mailOptions);
  console.log('Email sent:', result.messageId);
  return result;
};

export const sendSMS = async (phone: string, message: string): Promise<void> => {
  try {
    const params = new URLSearchParams({
      token: process.env.SPARROW_SMS_TOKEN || '',
      from: 'TheAlert',
      to: phone,
      text: message,
    });
    const response = await fetch(`https://api.sparrowsms.com/v2/sms/?${params.toString()}`, {
      method: 'POST',
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      console.error('❌ SMS Error:', data || response.statusText);
      return;
    }
    console.log('✅ SMS sent successfully:', data);
  } catch (error) {
    console.error('❌ SMS Error:', error instanceof Error ? error.message : error);
  }
};

const writeLog = async (content: string) => {
  try {
    const date = new Date().toISOString().split('T')[0];
    const logDir = path.resolve(process.cwd(), 'log');
    const logPath = path.join(logDir, `${date}-log.md`);
    const logEntry = `### 📬 ${new Date().toLocaleString()} Notification Log\n\n${content}\n\n---\n`;
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir);
    fs.appendFileSync(logPath, logEntry, 'utf8');
  } catch {
    // Ignore read-only filesystem errors on serverless hosts like Vercel
  }
};

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} meters`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatPrice(price: number): string {
  return price?.toLocaleString('en-NP') || '0';
}

function parseCoordinates(coords: any): { lat: number; lng: number } | null {
  if (!coords) return null;
  try {
    if (typeof coords === 'string') coords = JSON.parse(coords);
    if (coords.lat !== undefined && coords.lng !== undefined) {
      return { lat: parseFloat(coords.lat), lng: parseFloat(coords.lng) };
    }
    if (coords.latitude !== undefined && coords.longitude !== undefined) {
      return { lat: parseFloat(coords.latitude), lng: parseFloat(coords.longitude) };
    }
    return null;
  } catch {
    return null;
  }
}

function parseBudget(budget: string): number {
  if (!budget) return 0;
  return parseFloat(budget.replace(/[^\d.]/g, '')) || 0;
}

function scoreMatch(request: any, listing: any, distance: number | null): { score: number; maxScore: number } {
  let score = 0, maxScore = 0;

  maxScore += 25;
  if (listing.propertyType?.toLowerCase() === request.property_type?.toLowerCase()) score += 25;

  maxScore += 25;
  if (distance !== null) {
    if (distance <= 500) score += 25;
    else if (distance <= 1000) score += 20;
    else if (distance <= 2000) score += 10;
  } else {
    if (listing.address?.toLowerCase().includes(request.location?.toLowerCase()) ||
        listing.full_address?.toLowerCase().includes(request.location?.toLowerCase())) {
      score += 15;
    }
  }

  maxScore += 25;
  const budget = parseBudget(request.budget);
  const price = listing.price || 0;
  if (budget > 0 && price > 0) {
    const budgetDiff = Math.abs(price - budget) / budget;
    if (price <= budget) score += 25;
    else if (budgetDiff <= 0.1) score += 20;
    else if (budgetDiff <= 0.25) score += 10;
  }

  if (request.number_of_rooms) {
    maxScore += 10;
    const listingRooms = parseInt(listing.rooms) || 0;
    if (listingRooms >= request.number_of_rooms) score += 10;
    else if (listingRooms === request.number_of_rooms - 1) score += 5;
  }

  if (request.area) {
    maxScore += 10;
    const requestArea = parseFloat(request.area) || 0;
    const listingArea = parseFloat(listing.area) || 0;
    if (listingArea >= requestArea * 0.8) score += 10;
  }

  if (request.parking) {
    maxScore += 5;
    if (listing.parking && listing.parking !== 'No' && listing.parking !== '0') score += 5;
  }

  return { score, maxScore };
}

// Simple, clean Gmail-compatible email template
function generateEmailHTML(
  request: any,
  listing: any,
  distanceText: string,
  matchPercentage: number,
  propertyImages: string[],
  propertyLink: string,
  whatsappLink: string
): string {
  const mainImage = propertyImages[0] || '';
  const image2 = propertyImages[1] || '';
  const image3 = propertyImages[2] || '';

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
<p style="color:#e0e7ff;margin:10px 0 0 0;font-size:14px;">Hi ${request.full_name}, we found a property for you</p>
</td>
</tr>

<!-- Distance & Score -->
<tr>
<td style="padding:20px;">
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td width="48%" style="background-color:#ecfdf5;padding:15px;text-align:center;border-radius:8px;border:2px solid #10b981;">
<p style="margin:0;font-size:11px;color:#666;">DISTANCE</p>
<p style="margin:5px 0;font-size:22px;font-weight:bold;color:#10b981;">📍 ${distanceText}</p>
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
<h2 style="margin:0 0 5px 0;font-size:20px;color:#1f2937;">${listing.post_title || listing.propertyType}</h2>
<p style="margin:0 0 15px 0;font-size:13px;color:#6b7280;">📍 ${listing.address || listing.full_address}</p>

<!-- Price -->
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#10b981;border-radius:8px;margin-bottom:15px;">
<tr>
<td style="padding:20px;text-align:center;">
<p style="margin:0;font-size:12px;color:#d1fae5;">PRICE</p>
<p style="margin:5px 0;font-size:32px;font-weight:bold;color:#ffffff;">Rs. ${formatPrice(listing.price)}</p>
<p style="margin:0;font-size:12px;color:#d1fae5;">${listing.action === 'Sell' ? 'Total Price' : 'per month'}</p>
</td>
</tr>
</table>

<!-- Features -->
<table width="100%" cellpadding="0" cellspacing="5">
<tr>
${listing.propertyType ? `<td style="background-color:#f3f4f6;padding:12px;text-align:center;border-radius:6px;"><span style="font-size:18px;">🏠</span><br><span style="font-size:11px;color:#888;">Type</span><br><strong style="font-size:13px;">${listing.propertyType}</strong></td>` : ''}
${listing.rooms ? `<td style="background-color:#f3f4f6;padding:12px;text-align:center;border-radius:6px;"><span style="font-size:18px;">🛏️</span><br><span style="font-size:11px;color:#888;">Rooms</span><br><strong style="font-size:13px;">${listing.rooms}</strong></td>` : ''}
${listing.bathrooms ? `<td style="background-color:#f3f4f6;padding:12px;text-align:center;border-radius:6px;"><span style="font-size:18px;">🚿</span><br><span style="font-size:11px;color:#888;">Bath</span><br><strong style="font-size:13px;">${listing.bathrooms}</strong></td>` : ''}
${listing.parking ? `<td style="background-color:#f3f4f6;padding:12px;text-align:center;border-radius:6px;"><span style="font-size:18px;">🚗</span><br><span style="font-size:11px;color:#888;">Parking</span><br><strong style="font-size:13px;">${listing.parking}</strong></td>` : ''}
</tr>
</table>
</td>
</tr>

${listing.description ? `
<!-- Description -->
<tr>
<td style="padding:0 20px 20px 20px;">
<p style="margin:0 0 5px 0;font-size:13px;font-weight:bold;color:#374151;">Description:</p>
<p style="margin:0;font-size:13px;color:#6b7280;line-height:1.5;">${listing.description.substring(0, 200)}${listing.description.length > 200 ? '...' : ''}</p>
</td>
</tr>
` : ''}

<!-- Buttons -->
<tr>
<td style="padding:0 20px 15px 20px;">
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td style="background-color:#6366f1;border-radius:6px;text-align:center;">
<a href="${propertyLink}" style="display:block;padding:14px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;">🔍 View Full Details</a>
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
You requested: ${request.property_type} in ${request.location}<br>
Max 10 emails &amp; 3 SMS will be sent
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

export async function POST() {
  try {
    const supabase = getSupabaseAdmin();
    const { data: requests, error: reqError } = await supabase
      .from('property_requests')
      .select('*')
      .eq('hasPaid', 'yes');

    if (reqError) {
      console.error('Failed to fetch requests:', reqError);
      return NextResponse.json({ error: 'Failed to fetch requests' }, { status: 500 });
    }

    if (!requests || requests.length === 0) {
      return NextResponse.json({ success: true, message: 'No paid requests to process', notifiedCount: 0 });
    }

    let notifiedCount = 0;
    const results: any[] = [];

    for (const request of requests) {
      if (request.messageCount >= 3 && request.emailCount >= 10) {
        results.push({ requestId: request.id, status: 'skipped', reason: 'Notification limit reached' });
        continue;
      }

      const requestCoords = parseCoordinates(request.coordinates);

      const { data: listings, error: listError } = await supabase
        .from('listing')
        .select('*')
        .eq('active', true)
        .ilike('admin_status', 'approved')
        .eq('sold', false);

      if (listError || !listings || listings.length === 0) {
        results.push({ requestId: request.id, status: 'no_listings', reason: 'No active approved listings found' });
        continue;
      }

      const scoredListings = listings
        .map(listing => {
          const listingCoords = parseCoordinates(listing.coordinates);
          let distance: number | null = null;
          if (requestCoords && listingCoords) {
            distance = calculateDistance(requestCoords.lat, requestCoords.lng, listingCoords.lat, listingCoords.lng);
          }
          const { score, maxScore } = scoreMatch(request, listing, distance);
          const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
          return { listing, score, maxScore, percentage, distance };
        })
        .filter(item => {
          const withinDistance = item.distance === null || item.distance <= 2000;
          const goodMatch = item.percentage >= 60;
          return withinDistance && goodMatch;
        })
        .sort((a, b) => b.percentage - a.percentage);

      const bestMatch = scoredListings.find(item => item.listing.id !== request.lastlistingsent);

      if (!bestMatch) {
        results.push({ requestId: request.id, status: 'no_match', reason: 'No matching listings found' });
        continue;
      }

      const newListing = bestMatch.listing;
      const distanceText = bestMatch.distance !== null ? formatDistance(bestMatch.distance) : 'Nearby';
      const matchPercentage = Math.round(bestMatch.percentage);

      const { data: images } = await supabase
        .from('listingImages')
        .select('url')
        .eq('listing_id', newListing.id)
        .order('id', { ascending: true });

      const propertyImages = images?.map(img => img.url).filter(Boolean) || [];

      const propertyLink = `https://onlinehomenepal.com/view-listing/${newListing.id}`;
      const whatsappLink = `https://wa.me/977${request.phone}?text=${encodeURIComponent(
        `नमस्कार,\n\nम यो घरको बारेमा जानकारी लिन चाहन्छु:\n${propertyLink}\n\nकृपया थप जानकारी दिनुहोस् वा भेटको समय मिलाइदिनुहोस्।`
      )}`;

      const emailHTML = generateEmailHTML(
        request,
        newListing,
        distanceText,
        matchPercentage,
        propertyImages,
        propertyLink,
        whatsappLink
      );

      const smsMessage = `🏠 ${newListing.propertyType} - ${distanceText} टाढा
📍 ${newListing.address || newListing.full_address}
💰 Rs. ${formatPrice(newListing.price)}
🔗 ${propertyLink}`;

      let smsStatus = 'skipped';
      let emailStatus = 'skipped';

      if (request.messageCount < 3) {
        try {
          await sendSMS(request.phone, smsMessage);
          await supabase.from('property_requests').update({ messageCount: request.messageCount + 1 }).eq('id', request.id);
          smsStatus = 'sent';
        } catch (err) {
          console.error("SMS Error:", err);
          smsStatus = 'failed';
        }
      }

      if (request.emailCount < 10) {
        try {
          await sendEmail(
            request.email,
            `🏠 Property Found ${distanceText} from ${request.location} - Rs. ${formatPrice(newListing.price)}`,
            emailHTML
          );
          await supabase.from('property_requests').update({ emailCount: request.emailCount + 1 }).eq('id', request.id);
          emailStatus = 'sent';
        } catch (err) {
          console.error("Email Error:", err);
          emailStatus = 'failed';
        }
      }

      await supabase.from('property_requests').update({ lastlistingsent: newListing.id }).eq('id', request.id);

      await writeLog(`
**User:** ${request.full_name}  
**Email:** ${request.email}  
**Phone:** ${request.phone}  
**Requested:** ${request.property_type} in ${request.location}  
**Matched:** ${newListing.address || newListing.full_address} — Rs. ${formatPrice(newListing.price)}  
**Distance:** ${distanceText}  
**Match Score:** ${matchPercentage}%  
**Link:** ${propertyLink}  
**SMS Status:** ${smsStatus}  
**Email Status:** ${emailStatus}  
**Images:** ${propertyImages.length} images  
`);

      results.push({
        requestId: request.id,
        listingId: newListing.id,
        name: request.full_name,
        email: request.email,
        distance: distanceText,
        matchScore: `${matchPercentage}%`,
        price: `Rs. ${formatPrice(newListing.price)}`,
        images: propertyImages.length,
        smsStatus,
        emailStatus
      });

      notifiedCount++;
    }

    return NextResponse.json({ success: true, notifiedCount, totalRequests: requests.length, results });

  } catch (error) {
    console.error('Matching API Error:', error);
    return NextResponse.json({ error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
  }
}