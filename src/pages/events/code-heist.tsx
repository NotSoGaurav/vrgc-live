import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { formAuth, googleProvider } from '@/utils/firebase/client';
import {
  CodeHeistRegistration,
  CodeHeistSquadAllotment,
  CodeHeistTicketType,
} from '@/types/codeHeist';
import {
  fetchAllottedSquad,
  fetchCodeHeistRegistration,
} from '@/services/codeHeistService';

function TierArtwork({ type }: { type: CodeHeistTicketType }) {
  if (type === 'SOLO') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#34d399' }}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-7 18c0-3.866 3.134-7 7-7s7 3.134 7 7H5z" />
        </svg>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em' }}>
          1 MAFIA &bull; SOLO
        </span>
      </div>
    );
  }

  if (type === 'DUO') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fbbf24' }}>
        <svg width="42" height="32" viewBox="0 0 36 24" fill="currentColor" aria-hidden="true">
          <path d="M11 3a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm-6 16c0-3.314 2.686-6 6-6s6 2.686 6 6H5z" />
          <path d="M25 3a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm-6 16c0-3.314 2.686-6 6-6s6 2.686 6 6H19z" opacity="0.85" />
        </svg>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em' }}>
          2 MAFIA &bull; DUO
        </span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#38bdf8' }}>
      <svg width="52" height="32" viewBox="0 0 48 24" fill="currentColor" aria-hidden="true">
        <path d="M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm-5 14c0-2.761 2.239-5 5-5s5 2.239 5 5H3z" opacity="0.7" />
        <path d="M24 3a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm-6 16c0-3.314 2.686-6 6-6s6 2.686 6 6H18z" />
        <path d="M40 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm-5 14c0-2.761 2.239-5 5-5s5 2.239 5 5H35z" opacity="0.7" />
      </svg>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em' }}>
        ARMY &bull; FULL SQUAD
      </span>
    </div>
  );
}

export default function CodeHeistPage() {
  const [user, setUser] = useState<User | null>(null);
  const [registration, setRegistration] = useState<CodeHeistRegistration | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Squad allotment lookup state (for Solo & Duo)
  const [squadQuery, setSquadQuery] = useState('');
  const [squadResult, setSquadResult] = useState<CodeHeistSquadAllotment | null>(null);
  const [squadSearched, setSquadSearched] = useState(false);
  const [squadLoading, setSquadLoading] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(formAuth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser?.email) {
        const reg = await fetchCodeHeistRegistration(currentUser.email);
        if (reg) {
          setRegistration(reg);
          setSquadQuery(currentUser.email);
        }
      }
    });
    return () => unsub();
  }, []);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await signInWithPopup(formAuth, googleProvider);
      if (res.user?.email) {
        const reg = await fetchCodeHeistRegistration(res.user.email);
        if (reg) {
          setRegistration(reg);
        } else {
          setAuthError(`No Code Heist registration found for ${res.user.email}.`);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed.';
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(formAuth);
    setUser(null);
    setRegistration(null);
  };

  const handleSquadLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!squadQuery.trim()) return;
    setSquadLoading(true);
    setSquadSearched(true);
    const res = await fetchAllottedSquad(squadQuery);
    setSquadResult(res);
    setSquadLoading(false);
  };

  const handleDownloadTicket = () => {
    if (!registration) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 560;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#06140f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Border
    ctx.strokeStyle =
      registration.ticketType === 'DUO'
        ? '#fbbf24'
        : registration.ticketType === 'SQUAD'
        ? '#38bdf8'
        : '#34d399';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

    // Header
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`CODE HEIST 2026 • ${registration.ticketType} PASS`, 52, 72);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px monospace';
    ctx.fillText(registration.ticketId, 52, 106);

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(registration.teamName || registration.members[0]?.name || 'Participant', 52, 175);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '18px monospace';
    ctx.fillText('6 DEC 2026 // 15:45 IST  •  AUDITORIUM 2, AB-2', 52, 215);

    // Members
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '18px monospace';
    registration.members.slice(0, 5).forEach((m, idx) => {
      ctx.fillText(`• ${m.name} (${m.regNumber})`, 52, 268 + idx * 34);
    });

    // Footer
    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px monospace';
    ctx.fillText(`TXN: ${registration.vtopTransactionId}`, 52, 500);
    ctx.fillStyle = '#34d399';
    ctx.fillText(`CODE: ${registration.verificationCode}`, 360, 500);

    // Draw QR code on the right
    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(690, 140, 250, 250);
      ctx.drawImage(qrImg, 705, 155, 220, 220);

      const link = document.createElement('a');
      link.download = `code-heist-${registration.ticketId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
      registration.qrPayload
    )}`;
  };

  const qrUrl = registration
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
        registration.qrPayload
      )}`
    : '';

  const tierClass =
    registration?.ticketType === 'DUO'
      ? 'tier-duo'
      : registration?.ticketType === 'SQUAD'
      ? 'tier-squad'
      : 'tier-solo';

  return (
    <>
      <Head>
        <title>Code Heist — Ticket Release &amp; Squad Portal | VRGC</title>
        <meta
          name="description"
          content="Claim your Code Heist Solo, Duo, or Squad flip-pass with QR check-in and post-attendance squad allotment."
        />
      </Head>

      <main className="ch-page">
        <div className="ch-container">
          {/* Back link */}
          <div style={{ marginBottom: '1.5rem' }}>
            <Link
              href="/events"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
                color: '#6ee7b7',
              }}
            >
              &larr; BACK TO EVENTS
            </Link>
          </div>

          {/* Hero */}
          <header className="ch-hero">
            <div
              style={{
                display: 'inline-block',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.74rem',
                fontWeight: 700,
                letterSpacing: '0.14em',
                color: '#34d399',
                textTransform: 'uppercase',
              }}
            >
              VRGC TACTICAL 5V5 &bull; TICKET RELEASE
            </div>
            <h1 className="ch-title">CODE HEIST</h1>
            <p style={{ color: '#cbd5e1', fontSize: '1.05rem', lineHeight: 1.65 }}>
              A 5v5 game where strategy meets teamwork. Think smart, communicate effectively,
              outsmart your opponents, and compete to win exciting prizes!
            </p>
            <div className="ch-meta-bar">
              <span>SCHEDULE: 6 DEC 2026 // 15:45 IST</span>
              <span>VENUE: AUDITORIUM 2, ACADEMIC BLOCK 2</span>
            </div>
          </header>

          {/* Auth & Ticket Tier Preview */}
          <section className="ch-auth-panel" aria-label="Ticket Verification">
            {user ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#34d399' }}>
                    SIGNED IN AS
                  </div>
                  <div style={{ fontWeight: 600, color: '#fff' }}>{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ch-tab-btn"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div>
                <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1rem' }}>
                  Sign in with your registered email to load your official Code Heist pass.
                </p>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={authLoading}
                  className="heist-btn-primary"
                  style={{ padding: '0.75rem 1.75rem', fontSize: '0.9rem' }}
                >
                  {authLoading ? 'VERIFYING...' : 'SIGN IN WITH GOOGLE'}
                </button>
              </div>
            )}

            {authError && (
              <p style={{ color: '#f87171', fontSize: '0.84rem', marginTop: '0.85rem' }}>
                {authError}
              </p>
            )}
          </section>

          {/* 3D Interactive Flip Ticket */}
          {registration && (
            <section aria-label="Interactive Flip Ticket">
              <div className="ch-ticket-stage">
                <div
                  className={`ch-ticket-card ${isFlipped ? 'is-flipped' : ''}`}
                  onClick={() => setIsFlipped((prev) => !prev)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsFlipped((prev) => !prev);
                    }
                  }}
                  aria-label="Flip ticket to view QR code"
                >
                  {/* FRONT FACE */}
                  <div className={`ch-ticket-face ch-ticket-front ${tierClass}`}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                      }}
                    >
                      <TierArtwork type={registration.ticketType} />
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.74rem',
                          color: '#94a3b8',
                        }}
                      >
                        {registration.ticketId}
                      </span>
                    </div>

                    <div style={{ margin: '1.25rem 0' }}>
                      <h2
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '2.4rem',
                          lineHeight: 1,
                          margin: '0 0 0.4rem',
                          color: '#ffffff',
                        }}
                      >
                        {registration.teamName || registration.members[0]?.name}
                      </h2>
                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.76rem',
                          color: '#a7f3d0',
                          marginBottom: '0.85rem',
                        }}
                      >
                        6 DEC 2026 // 15:45 IST &bull; AUDITORIUM 2, AB-2
                      </div>

                      {/* Member Roster */}
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '0.45rem',
                        }}
                      >
                        {registration.members.map((m) => (
                          <span
                            key={m.regNumber}
                            style={{
                              fontSize: '0.76rem',
                              fontFamily: 'var(--font-mono)',
                              padding: '0.3rem 0.65rem',
                              borderRadius: '6px',
                              background: 'rgba(255, 255, 255, 0.06)',
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              color: '#e2e8f0',
                            }}
                          >
                            {m.name} ({m.regNumber})
                          </span>
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                        paddingTop: '0.85rem',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.74rem',
                        color: '#94a3b8',
                      }}
                    >
                      <span>TXN: {registration.vtopTransactionId}</span>
                      <span style={{ color: '#34d399', fontWeight: 700 }}>
                        TAP TO FLIP FOR QR &rarr;
                      </span>
                    </div>
                  </div>

                  {/* BACK FACE (QR CODE) */}
                  <div className="ch-ticket-face ch-ticket-back">
                    <div className="ch-qr-frame">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrUrl}
                        alt={`QR Code for ${registration.ticketId}`}
                        width={185}
                        height={185}
                      />
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        color: '#34d399',
                        letterSpacing: '0.1em',
                      }}
                    >
                      CODE: {registration.verificationCode}
                    </div>
                    <p
                      style={{
                        fontSize: '0.78rem',
                        color: '#94a3b8',
                        maxWidth: '340px',
                        margin: '0.45rem 0 0',
                      }}
                    >
                      Scan at Auditorium 2 check-in desk. Duo &amp; Squad passes allow per-member attendance verification.
                    </p>
                  </div>
                </div>
              </div>

              <div className="ch-flip-hint">
                CLICK OR TAP TICKET TO FLIP BETWEEN PASS &amp; QR CODE
              </div>

              <div style={{ textAlign: 'center', marginBottom: '3.5rem', marginTop: '-2.5rem' }}>
                <button
                  type="button"
                  onClick={handleDownloadTicket}
                  className="heist-btn-primary"
                  style={{ padding: '0.75rem 1.75rem', fontSize: '0.88rem' }}
                >
                  DOWNLOAD TICKET (PNG) &darr;
                </button>
              </div>
            </section>
          )}

          {/* Bottom Section: Get Your Squad Details (for Solo & Duo) */}
          <section className="ch-squad-section" aria-label="Get Your Squad Details">
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '2.1rem',
                margin: '0 0 0.4rem',
                color: '#ffffff',
              }}
            >
              GET YOUR SQUAD DETAILS
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.92rem', margin: 0, lineHeight: 1.55 }}>
              Registered as <strong>Solo</strong> or <strong>Duo</strong>? After venue attendance is marked, enter your VIT Bhopal email or registration number below to view your allotted 5-player squad.
            </p>

            <form onSubmit={handleSquadLookup} className="ch-squad-form">
              <input
                type="text"
                className="ch-squad-input"
                placeholder="Enter email or reg number (e.g. 24BCE10012)"
                value={squadQuery}
                onChange={(e) => setSquadQuery(e.target.value)}
              />
              <button
                type="submit"
                disabled={squadLoading}
                className="heist-btn-primary"
                style={{ padding: '0.8rem 1.5rem', fontSize: '0.86rem' }}
              >
                {squadLoading ? 'SEARCHING...' : 'FIND MY SQUAD'}
              </button>
            </form>

            {squadSearched && !squadLoading && (
              <div style={{ marginTop: '1.5rem' }}>
                {squadResult ? (
                  <div
                    style={{
                      padding: '1.25rem',
                      borderRadius: '12px',
                      background: 'rgba(16, 185, 129, 0.08)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        marginBottom: '0.85rem',
                      }}
                    >
                      <strong style={{ color: '#34d399', fontSize: '1.05rem' }}>
                        {squadResult.squadName}
                      </strong>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#fbbf24' }}>
                        {squadResult.tableNumber} &bull; {squadResult.slotTime}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      {squadResult.members.map((m) => (
                        <div
                          key={m.regNumber}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '0.84rem',
                            fontFamily: 'var(--font-mono)',
                            color: '#e2e8f0',
                            padding: '0.4rem 0.65rem',
                            background: 'rgba(0, 0, 0, 0.3)',
                            borderRadius: '6px',
                          }}
                        >
                          <span>{m.name} ({m.regNumber})</span>
                          <span style={{ color: '#6ee7b7' }}>{m.originType}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p style={{ color: '#fbbf24', fontSize: '0.88rem', margin: 0 }}>
                    No squad allotted yet for &ldquo;{squadQuery}&rdquo;. Squads are assigned after venue attendance check-in.
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
