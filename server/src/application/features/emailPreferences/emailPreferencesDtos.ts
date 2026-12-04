/** A person's e-mail choices. emailEnabled says whether this server sends e-mail at all. */
export interface EmailPreferencesDto { notificationsByEmail: boolean; weeklyDigestByEmail: boolean; emailEnabled: boolean }
export interface UpdateMyEmailPreferencesCommand { notificationsByEmail: boolean; weeklyDigestByEmail: boolean }
