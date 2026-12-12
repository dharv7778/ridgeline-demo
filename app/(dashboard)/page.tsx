import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight, Map, Users, CloudSun } from 'lucide-react';
import { TrailCard } from './trail-card';

export default function HomePage() {
  return (
    <main>
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-12 lg:gap-8">
            <div className="sm:text-center md:max-w-2xl md:mx-auto lg:col-span-6 lg:text-left">
              <h1 className="text-4xl font-bold text-forest-900 tracking-tight sm:text-5xl md:text-6xl">
                Find your next trail
                <span className="block text-trail-500">and bring your crew</span>
              </h1>
              <p className="mt-3 text-base text-gray-600 sm:mt-5 sm:text-xl lg:text-lg xl:text-xl">
                Maps, conditions and trip plans for every hike, shared with
                everyone you're heading out with.
              </p>
              <div className="mt-8 sm:max-w-lg sm:mx-auto sm:text-center lg:text-left lg:mx-0">
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="text-lg rounded-full"
                >
                  <Link href="/pricing">
                    See plans
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              </div>
            </div>
            <div className="mt-12 relative sm:max-w-lg sm:mx-auto lg:mt-0 lg:max-w-none lg:mx-0 lg:col-span-6 lg:flex lg:items-center">
              <TrailCard />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-3 lg:gap-8">
            <div>
              <div className="flex items-center justify-center h-12 w-12 rounded-md bg-forest-700 text-white">
                <Map className="h-6 w-6" />
              </div>
              <div className="mt-5">
                <h2 className="text-lg font-medium text-forest-900">
                  Trail maps
                </h2>
                <p className="mt-2 text-base text-gray-600">
                  Detailed routes with distance, elevation and time, ready
                  before you reach the trailhead.
                </p>
              </div>
            </div>

            <div className="mt-10 lg:mt-0">
              <div className="flex items-center justify-center h-12 w-12 rounded-md bg-forest-700 text-white">
                <Users className="h-6 w-6" />
              </div>
              <div className="mt-5">
                <h2 className="text-lg font-medium text-forest-900">
                  Plan with your crew
                </h2>
                <p className="mt-2 text-base text-gray-600">
                  Invite friends to your team and keep everyone on the same
                  plan.
                </p>
              </div>
            </div>

            <div className="mt-10 lg:mt-0">
              <div className="flex items-center justify-center h-12 w-12 rounded-md bg-forest-700 text-white">
                <CloudSun className="h-6 w-6" />
              </div>
              <div className="mt-5">
                <h2 className="text-lg font-medium text-forest-900">
                  Conditions
                </h2>
                <p className="mt-2 text-base text-gray-600">
                  Weather and trail reports so you know what to expect.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-cream-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-2 lg:gap-8 lg:items-center">
            <div>
              <h2 className="text-3xl font-bold text-forest-900 sm:text-4xl">
                Ready to hit the trail?
              </h2>
              <p className="mt-3 max-w-3xl text-lg text-gray-600">
                Pick a plan for you and your crew. Every plan starts with a
                free trial.
              </p>
            </div>
            <div className="mt-8 lg:mt-0 flex justify-center lg:justify-end">
              <Button
                asChild
                size="lg"
                variant="outline"
                className="text-lg rounded-full"
              >
                <Link href="/pricing">
                  View plans
                  <ArrowRight className="ml-3 h-6 w-6" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
