/** Shared initials for React avatars and native tooltip profile previews. */
export function avatarInitials(name:string){return name.trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]??'').join('');}
