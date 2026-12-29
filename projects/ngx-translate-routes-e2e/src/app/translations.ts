import { TranslationObject } from '@ngx-translate/core'

export const translations: Record<string, TranslationObject> = {
  en: {
    titles: { home: 'Home', team: 'Team {{id}}', member: 'Member {{id}}' },
    routes: { team: 'company' },
  },
  es: {
    titles: { home: 'Inicio', team: 'Equipo {{id}}', member: 'Miembro {{id}}' },
    routes: {
      home: 'inicio',
      team: 'compañía',
      // Nested keys resolve an opened URL, the top level one is what writes the segment.
      users: { root: 'usuarios', profile: 'perfil' },
      profile: 'perfil',
    },
  },
}
