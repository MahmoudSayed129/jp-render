import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, LogOut, Key, Users, RefreshCw, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/logo.png";

interface AccessPassword {
  id: string;
  password_code: string;
  customer_name: string;
  customer_email: string;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [passwords, setPasswords] = useState<AccessPassword[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form state
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [passwordCode, setPasswordCode] = useState("");

  useEffect(() => {
    checkAdminAndLoad();
  }, []);

  const checkAdminAndLoad = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate('/admin-auth');
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', session.user.id)
      .maybeSingle();

    if (!profile?.is_admin) {
      await supabase.auth.signOut();
      navigate('/admin-auth');
      return;
    }

    loadPasswords();
  };

  const loadPasswords = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('access_passwords')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error("Fehler beim Laden der Passwörter");
      console.error(error);
    } else {
      setPasswords(data || []);
    }
    setLoading(false);
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPasswordCode(result);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    const { error } = await supabase
      .from('access_passwords')
      .insert({
        password_code: passwordCode,
        customer_name: customerName,
        customer_email: customerEmail,
      });

    if (error) {
      if (error.code === '23505') {
        toast.error("Dieses Passwort existiert bereits");
      } else {
        toast.error("Fehler beim Erstellen");
        console.error(error);
      }
    } else {
      toast.success("Zugangspasswort erstellt!");
      setCustomerName("");
      setCustomerEmail("");
      setPasswordCode("");
      setShowForm(false);
      loadPasswords();
    }
    setCreating(false);
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('access_passwords')
      .update({ is_active: !currentStatus })
      .eq('id', id);

    if (error) {
      toast.error("Fehler beim Aktualisieren");
    } else {
      toast.success(currentStatus ? "Passwort deaktiviert" : "Passwort aktiviert");
      loadPasswords();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Sind Sie sicher, dass Sie dieses Passwort löschen möchten?")) {
      return;
    }

    const { error } = await supabase
      .from('access_passwords')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error("Fehler beim Löschen");
    } else {
      toast.success("Passwort gelöscht");
      loadPasswords();
    }
  };

  const handleCopyPassword = (password: string, id: string) => {
    navigator.clipboard.writeText(password);
    setCopiedId(id);
    toast.success("Passwort kopiert!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin-auth');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={logo} alt="Logo" className="h-12" />
            <div>
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <p className="text-muted-foreground">Zugangspasswörter verwalten</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Abmelden
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{passwords.length}</p>
                  <p className="text-sm text-muted-foreground">Gesamt Passwörter</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-500/10 rounded-lg">
                  <Key className="h-6 w-6 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {passwords.filter(p => p.is_active).length}
                  </p>
                  <p className="text-sm text-muted-foreground">Aktive Passwörter</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-500/10 rounded-lg">
                  <Key className="h-6 w-6 text-orange-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {passwords.filter(p => !p.is_active).length}
                  </p>
                  <p className="text-sm text-muted-foreground">Inaktive Passwörter</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Create New Password */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Zugangspasswörter</CardTitle>
                <CardDescription>
                  Erstellen und verwalten Sie Zugangspasswörter für Ihre Kunden
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={loadPasswords} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Aktualisieren
                </Button>
                <Button onClick={() => setShowForm(!showForm)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Neues Passwort
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Create Form */}
            {showForm && (
              <Card className="border-2 border-primary/20 bg-primary/5">
                <CardContent className="pt-6">
                  <form onSubmit={handleCreate} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="customerName">Kundenname</Label>
                        <Input
                          id="customerName"
                          placeholder="Max Mustermann"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="customerEmail">E-Mail</Label>
                        <Input
                          id="customerEmail"
                          type="email"
                          placeholder="kunde@example.com"
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="passwordCode">Passwort-Code</Label>
                        <div className="flex gap-2">
                          <Input
                            id="passwordCode"
                            placeholder="ABCD1234"
                            value={passwordCode}
                            onChange={(e) => setPasswordCode(e.target.value.toUpperCase())}
                            required
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={generateRandomPassword}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" disabled={creating}>
                        {creating ? "Erstellen..." : "Passwort erstellen"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowForm(false)}
                      >
                        Abbrechen
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Passwords Table */}
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent" />
              </div>
            ) : passwords.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Noch keine Passwörter erstellt. Klicken Sie auf "Neues Passwort" um zu beginnen.
              </div>
            ) : (
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kunde</TableHead>
                      <TableHead>E-Mail</TableHead>
                      <TableHead>Passwort</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Erstellt</TableHead>
                      <TableHead>Letzte Nutzung</TableHead>
                      <TableHead className="text-right">Aktionen</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {passwords.map((pw) => (
                      <TableRow key={pw.id}>
                        <TableCell className="font-medium">{pw.customer_name}</TableCell>
                        <TableCell>{pw.customer_email}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <code className="bg-muted px-2 py-1 rounded text-sm">
                              {pw.password_code}
                            </code>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleCopyPassword(pw.password_code, pw.id)}
                            >
                              {copiedId === pw.id ? (
                                <Check className="h-4 w-4 text-green-500" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={pw.is_active ? "default" : "secondary"}
                            className="cursor-pointer"
                            onClick={() => handleToggleActive(pw.id, pw.is_active)}
                          >
                            {pw.is_active ? "Aktiv" : "Inaktiv"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(pw.created_at)}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {pw.last_used_at ? formatDate(pw.last_used_at) : "Nie"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleDelete(pw.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
