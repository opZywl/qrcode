import type { TranslationValue } from "@/lib/i18n"
import type { PayloadError } from "./payload"

export const PAYLOAD_ERROR_MESSAGES: Record<PayloadError, TranslationValue> = {
  urlRequired: {
    pt: "Digite uma URL ou texto para codificar.",
    en: "Enter a URL or text to encode.",
    es: "Escribe una URL o un texto para codificar.",
  },
  urlInvalid: {
    pt: "Este endereço está incompleto ou tem algo que não cabe nele, como espaço ou vírgula. Confira o link.",
    en: "This address is incomplete or has something that doesn't belong, such as a space or a comma. Check the link.",
    es: "Esta dirección está incompleta o tiene algo que no va, como un espacio o una coma. Revisa el enlace.",
  },
  wifiSsidRequired: {
    pt: "Informe o nome da rede (SSID).",
    en: "Enter the network name (SSID).",
    es: "Indica el nombre de la red (SSID).",
  },
  wifiPasswordRequired: {
    pt: "Informe a senha da rede. Se ela for aberta, escolha \"Sem senha\" no tipo de segurança.",
    en: "Enter the network password. If the network is open, choose \"No password\" as the security type.",
    es: "Indica la contraseña de la red. Si es abierta, elige \"Sin contraseña\" en el tipo de seguridad.",
  },
  wifiPasswordInvalid: {
    pt: "A senha de uma rede WPA tem de 8 a 63 caracteres. Confira se falta algo.",
    en: "A WPA network password has 8 to 63 characters. Check if something is missing.",
    es: "La contraseña de una red WPA tiene de 8 a 63 caracteres. Revisa si falta algo.",
  },
  vcardNameRequired: {
    pt: "Informe pelo menos nome, sobrenome ou organização.",
    en: "Enter at least a first name, last name or organization.",
    es: "Indica al menos nombre, apellido u organización.",
  },
  vcardPhoneInvalid: {
    pt: "Telefone inválido. Use DDD + número, ex.: (11) 98888-7777. Se for de outro país, comece com + e o código do país.",
    en: "Invalid phone number. Use + and the country code, e.g. +1 555 123 4567.",
    es: "Teléfono no válido. Usa + y el código de país, p. ej. +34 612 345 678.",
  },
  vcardEmailInvalid: {
    pt: "Email inválido. Escreva só o endereço, sem nada antes nem depois, ex.: nome@exemplo.com.",
    en: "Invalid email. Enter only the address, with nothing before or after it, e.g. name@example.com.",
    es: "Correo no válido. Escribe solo la dirección, sin nada antes ni después, p. ej. nombre@ejemplo.com.",
  },
  vcardWebsiteInvalid: {
    pt: "Site inválido. Use um endereço sem espaços, ex.: exemplo.com.",
    en: "Invalid website. Use an address without spaces, e.g. example.com.",
    es: "Sitio web no válido. Usa una dirección sin espacios, p. ej. ejemplo.com.",
  },
  eventTitleRequired: {
    pt: "Informe o título do evento.",
    en: "Enter the event title.",
    es: "Indica el título del evento.",
  },
  eventDateRequired: {
    pt: "Informe a data de início.",
    en: "Enter the start date.",
    es: "Indica la fecha de inicio.",
  },
  eventStartTimeRequired: {
    pt: "Informe a hora de início, já que há uma hora de fim.",
    en: "Enter the start time, since there is an end time.",
    es: "Indica la hora de inicio, ya que hay una hora de fin.",
  },
  eventDateInvalid: {
    pt: "Data ou hora do evento inválida. Confira o ano.",
    en: "Invalid event date or time. Check the year.",
    es: "Fecha u hora del evento no válida. Revisa el año.",
  },
  eventEndBeforeStart: {
    pt: "O fim do evento precisa ser depois do início.",
    en: "The event must end after it starts.",
    es: "El evento debe terminar después de empezar.",
  },
  emailRequired: {
    pt: "Informe o email de destino.",
    en: "Enter the recipient email.",
    es: "Indica el correo de destino.",
  },
  emailInvalid: {
    pt: "Email de destino inválido. Escreva só o endereço, sem nada antes nem depois, ex.: nome@exemplo.com.",
    en: "Invalid recipient email. Enter only the address, with nothing before or after it, e.g. name@example.com.",
    es: "Correo de destino no válido. Escribe solo la dirección, sin nada antes ni después, p. ej. nombre@ejemplo.com.",
  },
  smsRequired: {
    pt: "Informe o número de destino.",
    en: "Enter the destination number.",
    es: "Indica el número de destino.",
  },
  smsInvalid: {
    pt: "Número de destino inválido. Use DDD + número, ex.: (11) 98888-7777. Se for de outro país, comece com + e o código do país.",
    en: "Invalid destination number. Use + and the country code, e.g. +1 555 123 4567.",
    es: "Número de destino no válido. Usa + y el código de país, p. ej. +34 612 345 678.",
  },
  geoRequired: {
    pt: "Latitude e longitude são obrigatórias.",
    en: "Latitude and longitude are required.",
    es: "La latitud y la longitud son obligatorias.",
  },
  geoInvalid: {
    pt: "Coordenadas inválidas: latitude entre -90 e 90, longitude entre -180 e 180.",
    en: "Invalid coordinates: latitude between -90 and 90, longitude between -180 and 180.",
    es: "Coordenadas no válidas: latitud entre -90 y 90, longitud entre -180 y 180.",
  },
  whatsappRequired: {
    pt: "Informe o número do WhatsApp.",
    en: "Enter the WhatsApp number.",
    es: "Indica el número de WhatsApp.",
  },
  whatsappInvalid: {
    pt: "Número inválido. Use DDD + número, ex.: (11) 98888-7777. Se for de outro país, comece com + e o código do país.",
    en: "Invalid number. Start with + and the country code, e.g. +1 555 123 4567.",
    es: "Número no válido. Empieza con + y el código de país, p. ej. +34 612 345 678.",
  },
  whatsappGroupRequired: {
    pt: "Informe o link de convite do grupo.",
    en: "Enter the group invite link.",
    es: "Indica el enlace de invitación del grupo.",
  },
  whatsappGroupInvalid: {
    pt: "Link inválido. Use um convite no formato https://chat.whatsapp.com/...",
    en: "Invalid link. Use an invite like https://chat.whatsapp.com/...",
    es: "Enlace no válido. Usa una invitación como https://chat.whatsapp.com/...",
  },
  phoneRequired: {
    pt: "Informe o número de telefone.",
    en: "Enter the phone number.",
    es: "Indica el número de teléfono.",
  },
  phoneInvalid: {
    pt: "Número de telefone inválido. Use DDD + número, ex.: (11) 98888-7777. Se for de outro país, comece com + e o código do país.",
    en: "Invalid phone number. Use + and the country code, e.g. +1 555 123 4567.",
    es: "Número de teléfono no válido. Usa + y el código de país, p. ej. +34 612 345 678.",
  },
  phoneLetters: {
    pt: "Use só números. Letras e ramal não entram no QR Code.",
    en: "Use numbers only. Letters and extensions do not go in the QR code.",
    es: "Usa solo números. Las letras y las extensiones no van en el código QR.",
  },
  phoneAreaCode: {
    pt: "Falta o DDD antes do número, ex.: (11) 98888-7777.",
    en: "The area code is missing, e.g. +55 (11) 98888-7777.",
    es: "Falta el código de área, p. ej. +55 (11) 98888-7777.",
  },
  pixKeyRequired: {
    pt: "Informe a chave PIX.",
    en: "Enter the PIX key.",
    es: "Indica la clave PIX.",
  },
  pixKeyInvalid: {
    pt: "Chave PIX inválida. Confira os números ou escolha o tipo de chave.",
    en: "Invalid PIX key. Check the numbers or choose the key type.",
    es: "Clave PIX no válida. Revisa los números o elige el tipo de clave.",
  },
  pixKeyAmbiguous: {
    pt: "Este número serve para CPF e para celular. Escolha o tipo de chave.",
    en: "This number works as a CPF and as a mobile phone. Choose the key type.",
    es: "Este número sirve como CPF y como móvil. Elige el tipo de clave.",
  },
  pixCpfInvalid: {
    pt: "CPF inválido. Confira os 11 números.",
    en: "Invalid CPF. Check the 11 digits.",
    es: "CPF no válido. Revisa los 11 números.",
  },
  pixCnpjInvalid: {
    pt: "CNPJ inválido. Confira os 14 caracteres.",
    en: "Invalid CNPJ. Check the 14 characters.",
    es: "CNPJ no válido. Revisa los 14 caracteres.",
  },
  pixPhoneInvalid: {
    pt: "Celular inválido. Use DDD + 9 números, ex.: (11) 98888-7777. O PIX só aceita celular do Brasil.",
    en: "Invalid mobile number. PIX only accepts Brazilian mobile numbers, e.g. +55 (11) 98888-7777.",
    es: "Móvil no válido. PIX solo acepta móviles de Brasil, p. ej. +55 (11) 98888-7777.",
  },
  pixEmailInvalid: {
    pt: "Email inválido para o PIX. Use até 77 caracteres, sem acentos, ex.: nome@exemplo.com.",
    en: "Invalid email for PIX. Use up to 77 characters without accents, e.g. name@example.com.",
    es: "Correo no válido para PIX. Usa hasta 77 caracteres sin acentos, p. ej. nombre@ejemplo.com.",
  },
  pixEvpInvalid: {
    pt: "Chave aleatória inválida. Copie a chave inteira no app do banco: são 36 caracteres com traços.",
    en: "Invalid random key. Copy the whole key from the banking app: 36 characters with dashes.",
    es: "Clave aleatoria no válida. Copia la clave completa desde la app del banco: 36 caracteres con guiones.",
  },
  pixNameRequired: {
    pt: "Informe o nome do beneficiário, com letras de A a Z.",
    en: "Enter the recipient name, using letters A to Z.",
    es: "Indica el nombre del beneficiario, con letras de la A a la Z.",
  },
  pixCityRequired: {
    pt: "Informe a cidade do beneficiário, com letras de A a Z.",
    en: "Enter the recipient city, using letters A to Z.",
    es: "Indica la ciudad del beneficiario, con letras de la A a la Z.",
  },
  pixAmountInvalid: {
    pt: "Valor inválido. Use apenas números, ex.: 10,50.",
    en: "Invalid amount. Use numbers only, e.g. 10.50.",
    es: "Importe no válido. Usa solo números, p. ej. 10,50.",
  },
  pixDescriptionTooLong: {
    pt: "A descrição passou do limite para esta chave. Encurte o texto.",
    en: "The description is over the limit for this key. Shorten the text.",
    es: "La descripción supera el límite para esta clave. Acorta el texto.",
  },
  appstoreIosRequired: {
    pt: "Informe a URL da App Store.",
    en: "Enter the App Store URL.",
    es: "Indica la URL de la App Store.",
  },
  appstoreAndroidRequired: {
    pt: "Informe a URL da Play Store.",
    en: "Enter the Play Store URL.",
    es: "Indica la URL de Play Store.",
  },
  appstoreUrlInvalid: {
    pt: "URL da loja inválida. Use um link http(s).",
    en: "Invalid store URL. Use an http(s) link.",
    es: "URL de la tienda no válida. Usa un enlace http(s).",
  },
  appstoreIosOfficial: {
    pt: "Use o link do app na App Store, ex.: https://apps.apple.com/app/id123456789.",
    en: "Use the App Store link, e.g. https://apps.apple.com/app/id123456789.",
    es: "Usa el enlace de la App Store, p. ej. https://apps.apple.com/app/id123456789.",
  },
  appstoreAndroidOfficial: {
    pt: "Use o link do app na Play Store, ex.: https://play.google.com/store/apps/details?id=com.exemplo.app.",
    en: "Use the Play Store link, e.g. https://play.google.com/store/apps/details?id=com.example.app.",
    es: "Usa el enlace de Play Store, p. ej. https://play.google.com/store/apps/details?id=com.ejemplo.app.",
  },
  mediaUrlRequired: {
    pt: "Informe a URL da mídia.",
    en: "Enter the media URL.",
    es: "Indica la URL del contenido.",
  },
  mediaUrlInvalid: {
    pt: "URL inválida. Use um link http(s).",
    en: "Invalid URL. Use an http(s) link.",
    es: "URL no válida. Usa un enlace http(s).",
  },
  meetingUrlRequired: {
    pt: "Informe a URL da reunião.",
    en: "Enter the meeting URL.",
    es: "Indica la URL de la reunión.",
  },
  meetingUrlInvalid: {
    pt: "URL da reunião inválida. Use um link http(s).",
    en: "Invalid meeting URL. Use an http(s) link.",
    es: "URL de la reunión no válida. Usa un enlace http(s).",
  },
  menuNameRequired: {
    pt: "Informe o nome do restaurante.",
    en: "Enter the restaurant name.",
    es: "Indica el nombre del restaurante.",
  },
  couponCodeRequired: {
    pt: "Informe o código do cupom.",
    en: "Enter the coupon code.",
    es: "Indica el código del cupón.",
  },
  couponDateInvalid: {
    pt: "Data de validade inválida. Confira o ano.",
    en: "Invalid expiry date. Check the year.",
    es: "Fecha de validez no válida. Revisa el año.",
  },
}
