import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { UserCircle } from "lucide-react";
import { customerSchema } from "@/lib/validation";

export default function CustomerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Check if user has customer role
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id);

      if (roles?.some(r => r.role === "customer")) {
        navigate("/customer-portal");
      } else {
        throw new Error("Access denied. Customer account required.");
      }
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
      await supabase.auth.signOut();
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate input
      const validated = customerSchema.parse({ 
        email, 
        password, 
        full_name: fullName, 
        phone, 
        id_number: idNumber 
      });

      // Sign up the user
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: validated.email,
        password: validated.password,
        options: {
          emailRedirectTo: `${window.location.origin}/customer-portal`,
        },
      });

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error("Signup failed");

      // Create customer profile
      const { error: customerError } = await supabase
        .from("customer_profiles")
        .insert({
          email: validated.email,
          name_en: validated.full_name,
          mobile: validated.phone,
          emirates_id: validated.id_number,
          type: 'individual',
        });

      if (customerError) throw customerError;

      // Role is automatically assigned by database trigger

      toast({
        title: "Account created!",
        description: "You can now log in with your credentials.",
      });

      setIsSignup(false);
      setFullName("");
      setPhone("");
      setIdNumber("");
    } catch (error: any) {
      toast({
        title: "Signup failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-card">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_hsl(145_100%_20%_/_0.15),transparent_50%),radial-gradient(ellipse_at_bottom_left,_hsl(120_100%_20%_/_0.1),transparent_50%)]" />
      
      <Card className="w-full max-w-md p-8 space-y-6 relative backdrop-blur-xl border-primary/20 shadow-[0_0_40px_hsl(var(--primary)_/_0.15)]">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-[0_0_30px_hsl(var(--primary)_/_0.4)]">
              <UserCircle className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
            {isSignup ? "Create Account" : "Customer Portal"}
          </h1>
          <p className="text-sm text-foreground/80">ALTRACS Rental Management</p>
          <p className="text-xs text-muted-foreground">Powered by ezDevsoft</p>
        </div>

        <form onSubmit={isSignup ? handleSignup : handleLogin} className="space-y-4">
          {isSignup && (
            <>
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="bg-input/50 border-border/50 focus:border-primary/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+971 50 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="bg-input/50 border-border/50 focus:border-primary/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="idNumber">ID Number</Label>
                <Input
                  id="idNumber"
                  type="text"
                  placeholder="784-1234-1234567-1"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  className="bg-input/50 border-border/50 focus:border-primary/50"
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="bg-input/50 border-border/50 focus:border-primary/50"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="bg-input/50 border-border/50 focus:border-primary/50"
            />
          </div>

          <Button 
            type="submit" 
            className="w-full bg-gradient-to-r from-primary to-primary/80 hover:shadow-[0_0_30px_hsl(var(--primary)_/_0.4)]" 
            disabled={loading}
          >
            {loading ? "Please wait..." : (isSignup ? "Create Account" : "Sign In")}
          </Button>
        </form>

        <div className="text-center">
          <Button
            variant="link"
            className="text-sm text-primary hover:text-primary/80"
            onClick={() => setIsSignup(!isSignup)}
          >
            {isSignup ? "Already have an account? Sign in" : "Need an account? Sign up"}
          </Button>
        </div>

        <div className="text-center pt-4 border-t border-border/50">
          <Button
            variant="link"
            className="text-sm text-muted-foreground hover:text-foreground"
            onClick={() => navigate("/login")}
          >
            Staff Login
          </Button>
        </div>
      </Card>
    </div>
  );
}