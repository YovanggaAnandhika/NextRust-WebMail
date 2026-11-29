import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const domain =
    request.nextUrl.searchParams.get("emailaddress")?.split("@")[1] ??
    process.env.MAIL_PRIMARY_DOMAIN ??
    "dkamail.local";
  const mailHost = `mail.${domain}`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<clientConfig version="1.1">
  <emailProvider id="${domain}">
    <domain>${domain}</domain>
    <displayName>DKAMAIL (${domain})</displayName>
    <incomingServer type="imap">
      <hostname>${mailHost}</hostname>
      <port>993</port>
      <socketType>SSL</socketType>
      <authentication>password-cleartext</authentication>
      <username>%EMAILADDRESS%</username>
    </incomingServer>
    <outgoingServer type="smtp">
      <hostname>${mailHost}</hostname>
      <port>587</port>
      <socketType>STARTTLS</socketType>
      <authentication>password-cleartext</authentication>
      <username>%EMAILADDRESS%</username>
    </outgoingServer>
  </emailProvider>
</clientConfig>`;

  return new NextResponse(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
