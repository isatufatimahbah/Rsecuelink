import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">RescueLink Core</CardTitle>
          <CardDescription>
            Connecting Trapped Citizens with Local Volunteer Responders in Real
            Time.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button
            render={<Link href="/rescuelink" />}
            className="w-full py-6 text-lg"
            size="lg"
          >
            Send SOS
          </Button>
          <Button
            render={<Link href="/rescuelink/responder" />}
            variant="outline"
            className="w-full py-6 text-lg"
            size="lg"
          >
            Responder Dashboard
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
