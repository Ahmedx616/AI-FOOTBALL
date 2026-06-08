import { useGetFixtures, useGetLeagues, getGetFixturesQueryKey } from "@workspace/api-client-react";
import { useState, useMemo } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Activity, Calendar, Trophy, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const [selectedLeague, setSelectedLeague] = useState<string>("all");
  const today = format(new Date(), "yyyy-MM-dd");

  const { data: leagues, isLoading: leaguesLoading } = useGetLeagues({
    query: {
      queryKey: ["leagues"],
    }
  });

  const { data: fixtures, isLoading: fixturesLoading } = useGetFixtures(
    { date: today },
    {
      query: {
        queryKey: getGetFixturesQueryKey({ date: today }),
      }
    }
  );

  const filteredFixtures = useMemo(() => {
    if (!fixtures) return [];
    if (selectedLeague === "all") return fixtures;
    return fixtures.filter(f => f.leagueId.toString() === selectedLeague);
  }, [fixtures, selectedLeague]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500" dir="auto">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
          <Activity className="h-8 w-8 text-primary" />
          Today's Predictions
        </h1>
        <p className="text-muted-foreground text-lg max-w-2xl">
          AI-powered match analysis and predictive insights for professional scouting.
        </p>
      </div>

      {leaguesLoading ? (
        <Skeleton className="h-10 w-full max-w-md rounded-md" />
      ) : (
        <Tabs defaultValue="all" value={selectedLeague} onValueChange={setSelectedLeague} className="w-full overflow-x-auto">
          <TabsList className="bg-card border border-border w-max">
            <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              All Leagues
            </TabsTrigger>
            {leagues?.map((league) => (
              <TabsTrigger 
                key={league.id} 
                value={league.id.toString()}
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex items-center gap-2"
              >
                {league.logo && <img src={league.logo} alt={league.name} className="w-4 h-4 object-contain" />}
                {league.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {fixturesLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))
        ) : filteredFixtures.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-card rounded-xl border border-border px-6">
            <Calendar className="h-14 w-14 text-muted-foreground mx-auto mb-5 opacity-40" />
            <h3 className="text-xl font-semibold text-foreground mb-2">لا توجد مباريات اليوم</h3>
            <p className="text-muted-foreground max-w-md mx-auto text-sm leading-relaxed mb-4">
              {selectedLeague !== "all"
                ? "لا توجد مباريات لهذه البطولة اليوم. جرّب بطولة أخرى."
                : "لا توجد مباريات مجدولة اليوم في البطولات المتاحة. قد يكون هذا بسبب فترة الاستراحة الصيفية أو الوصول لحد الطلبات اليومي المجاني (100/يوم)."}
            </p>
            {selectedLeague === "all" && (
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary border border-primary/20 rounded-lg px-4 py-2 text-xs font-medium">
                <Activity className="w-3.5 h-3.5" />
                ستعود المباريات غداً أو عند تجديد حد الـ API
              </div>
            )}
          </div>
        ) : (
          filteredFixtures.map((fixture, i) => (
            <motion.div
              key={fixture.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link href={`/fixture/${fixture.id}`} className="block h-full transition-transform hover:-translate-y-1">
                <Card className="h-full bg-card border-card-border hover:border-primary/50 transition-colors group overflow-hidden relative">
                  {/* Status indicator line */}
                  <div className={`absolute top-0 left-0 w-full h-1 ${['1H', '2H', 'HT', 'ET', 'P'].includes(fixture.statusShort || '') ? 'bg-primary' : 'bg-transparent'}`} />
                  
                  <CardContent className="p-5 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium uppercase tracking-wider">
                        <Trophy className="w-3 h-3" />
                        <span className="truncate max-w-[120px]">{fixture.leagueName}</span>
                      </div>
                      
                      {['1H', '2H', 'HT', 'ET', 'P'].includes(fixture.statusShort || '') ? (
                        <Badge variant="default" className="bg-primary/20 text-primary border border-primary/30 flex items-center gap-1.5 font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                          {fixture.elapsed}'
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground bg-background">
                          {fixture.statusShort}
                        </Badge>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-center gap-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 font-semibold text-lg">
                          <img src={fixture.homeTeam.logo} alt="" className="w-8 h-8 object-contain" />
                          <span className="line-clamp-1">{fixture.homeTeam.name}</span>
                        </div>
                        <span className="text-xl font-bold font-mono">
                          {fixture.homeGoals ?? '-'}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 font-semibold text-lg">
                          <img src={fixture.awayTeam.logo} alt="" className="w-8 h-8 object-contain" />
                          <span className="line-clamp-1">{fixture.awayTeam.name}</span>
                        </div>
                        <span className="text-xl font-bold font-mono">
                          {fixture.awayGoals ?? '-'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-border flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-primary" />
                        AI Prediction Available
                      </span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
