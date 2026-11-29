/** French WhatsApp message carrying the sign-up link of a code. */
export function whatsappMessage(code) {
  return [
    `Bonjour, voici votre code d’invitation FightHub pour ${code.club.name} : ${code.code}.`,
    `Créez votre compte coach avec ce lien : ${code.registration_url}`,
  ].join('\n')
}

/** wa.me link that opens WhatsApp with the message ready to send. */
export function whatsappUrl(code) {
  return `https://wa.me/?text=${encodeURIComponent(whatsappMessage(code))}`
}
