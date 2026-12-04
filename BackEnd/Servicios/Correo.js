async function enviarCorreoRestablecimiento(destinatario, urlRestablecimiento) {
  const respuesta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [destinatario],
      subject: 'Restablecé tu contraseña de Nuestro Oasis',
      text: [
        'Recibimos una solicitud para restablecer la contraseña de tu cuenta de Nuestro Oasis.',
        `Usá este enlace dentro de la próxima hora: ${urlRestablecimiento}`,
        'Si no solicitaste este cambio, podés ignorar este email.',
      ].join('\n\n'),
      html: `
        <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta de Nuestro Oasis.</p>
        <p><a href="${urlRestablecimiento}">Restablecer contraseña</a></p>
        <p>El enlace vence en una hora. Si no solicitaste este cambio, podés ignorar este email.</p>
      `,
    }),
  })

  if (!respuesta.ok) {
    const detalle = await respuesta.text()
    throw new Error(`Resend respondió ${respuesta.status}: ${detalle.slice(0, 500)}`)
  }
}

module.exports = { enviarCorreoRestablecimiento }
