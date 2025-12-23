import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo.png";

const STORAGE_KEY = "app_authenticated";
const NAME_STORAGE_KEY = "app_user_name";

interface PasswordProtectionProps {
  children: React.ReactNode;
}

export const getUserName = (): string | null => {
  return sessionStorage.getItem(NAME_STORAGE_KEY);
};

export const logout = (): void => {
  sessionStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(NAME_STORAGE_KEY);
  window.location.reload();
};

const PasswordProtection = ({ children }: PasswordProtectionProps) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    // Check if user is already authenticated
    const authenticated = sessionStorage.getItem(STORAGE_KEY);
    if (authenticated === "true") {
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChecking(true);
    setError("");
    
    try {
      // Check password against database
      const { data, error: dbError } = await supabase
        .from('access_passwords')
        .select('id, password_code, customer_name')
        .eq('password_code', password.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();

      if (dbError) {
        console.error('Database error:', dbError);
        setError("Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.");
        setPassword("");
        setIsChecking(false);
        return;
      }

      if (data) {
        // Valid password found - update last_used_at
        await supabase
          .from('access_passwords')
          .update({ last_used_at: new Date().toISOString() })
          .eq('id', data.id);

        sessionStorage.setItem(STORAGE_KEY, "true");
        sessionStorage.setItem(NAME_STORAGE_KEY, data.customer_name);
        setIsAuthenticated(true);
        setError("");
      } else {
        setError("Ungültiges Passwort. Bitte versuchen Sie es erneut.");
        setPassword("");
      }
    } catch (err) {
      console.error('Error checking password:', err);
      setError("Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.");
      setPassword("");
    } finally {
      setIsChecking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/20">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/20 p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <img src={logo} alt="J&P Mentoring" className="h-16" />
            </div>
            <CardTitle className="flex items-center justify-center gap-2">
              <Lock className="h-5 w-5" />
              Geschützter Zugang
            </CardTitle>
            <CardDescription>
              Bitte geben Sie Ihr Zugangspasswort ein
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Input
                  type="password"
                  placeholder="Passwort eingeben"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  className="w-full text-center text-lg tracking-widest"
                  autoFocus
                  disabled={isChecking}
                />
              </div>
              
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full" disabled={isChecking}>
                {isChecking ? "Wird überprüft..." : "Zugang freischalten"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

export default PasswordProtection;
