// HTML5 Canvas Digital Certificate Generator & Viewer Logic

let CURRENT_CERT_DATA = {
  title: 'Python & Artificial Intelligence Fundamentals',
  id: 'EDU-2026-8891'
};

function viewCertificateModal(courseTitle, certId) {
  CURRENT_CERT_DATA.title = courseTitle;
  CURRENT_CERT_DATA.id = certId;

  const modal = document.getElementById('certificateModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderCertificateCanvas();
    triggerConfetti();
  }
}

function closeCertificateModal() {
  const modal = document.getElementById('certificateModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function renderCertificateCanvas() {
  const canvas = document.getElementById('certCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;

  // 1. Background Fill with Subtle Luxury Radial Gradient
  const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 50, width / 2, height / 2, 450);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Ornate Double Gold Border
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Corner Flourish Highlights
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(16, 16, 14, 14);
  ctx.fillRect(width - 30, 16, 14, 14);
  ctx.fillRect(16, height - 30, 14, 14);
  ctx.fillRect(width - 30, height - 30, 14, 14);

  // 3. Header Title & Subtitle
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EDUMIND AI • VERIFIED ACADEMIC CREDENTIAL', width / 2, 75);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CERTIFICATE OF COMPLETION', width / 2, 115);

  // Decorative Underline
  const goldGrad = ctx.createLinearGradient(width / 2 - 120, 0, width / 2 + 120, 0);
  goldGrad.addColorStop(0, 'transparent');
  goldGrad.addColorStop(0.5, '#f59e0b');
  goldGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = goldGrad;
  ctx.fillRect(width / 2 - 120, 128, 240, 2);

  // 4. Recipient Name Section
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('THIS IS PROUDLY PRESENTED TO', width / 2, 175);

  ctx.fillStyle = '#818cf8';
  ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(STATE.userName, width / 2, 220);

  // 5. Course Details
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('for successfully mastering the curriculum and assessments in', width / 2, 265);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`"${CURRENT_CERT_DATA.title}"`, width / 2, 305);

  // 6. Metallic Gold Seal & Verification Stamp
  // Draw Circular Seal Body
  const sealX = width / 2;
  const sealY = 410;
  const sealRadius = 38;

  const sealGrad = ctx.createRadialGradient(sealX - 10, sealY - 10, 5, sealX, sealY, sealRadius);
  sealGrad.addColorStop(0, '#fef08a');
  sealGrad.addColorStop(0.5, '#f59e0b');
  sealGrad.addColorStop(1, '#b45309');

  ctx.beginPath();
  ctx.arc(sealX, sealY, sealRadius, 0, Math.PI * 2);
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Seal Icon / Text
  ctx.fillStyle = '#78350f';
  ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OFFICIAL', sealX, sealY - 5);
  ctx.fillText('SEAL', sealX, sealY + 10);

  // 7. Footer Signatures & Metadata
  // Left: Authorized AI System Signature
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  ctx.font = '11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('VERIFIED BY:', 60, 480);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EduMind AI Evaluation Engine', 60, 500);

  // Right: Certificate ID & Verification Code
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = '11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CERTIFICATE ID:', width - 60, 480);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 13px "Fira Code", monospace';
  ctx.fillText(CURRENT_CERT_DATA.id, width - 60, 500);
}

function downloadCertificateCanvas() {
  const canvas = document.getElementById('certCanvas');
  if (!canvas) return;

  const link = document.createElement('a');
  link.download = `EduMind_Certificate_${CURRENT_CERT_DATA.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('Certificate PNG downloaded successfully!', 'success');
}
