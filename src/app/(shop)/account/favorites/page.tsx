import { Heart } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Favoriter" };

export default function FavoritesPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Favoriter</h1>
      </header>
      <Card>
        <CardContent className="py-16 text-center">
          <Heart className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-base font-medium">Inga favoriter än</p>
          <p className="mt-1 text-sm text-muted-foreground">Tryck på hjärtat på en produkt för att spara den.</p>
        </CardContent>
      </Card>
    </div>
  );
}
