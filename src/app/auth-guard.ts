import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { supabase } from './supabase.client';

export const authGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  
  // Le preguntamos a Supabase si hay alguien con la sesión iniciada
  const { data: { session } } = await supabase.auth.getSession();

  if (session) {
    return true; // ¡Pásale, eres admin!
  } else {
    router.navigate(['/login']); // Te mando a la pantalla de login
    return false;
  }
};