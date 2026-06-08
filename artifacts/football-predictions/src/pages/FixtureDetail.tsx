import {
  useGetFixture,
  useGetFixturePrediction,
  useGetFixtureStats,
  getGetFixtureQueryKey,
  getGetFixturePredictionQueryKey,
  getGetFixtureStatsQueryKey,
} from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  BrainCircuit,
  Sparkles,
  History,
  BarChart3,
  AlertCircle,
  Star,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useState } from "react";

function FormDots({ form }: { form: string }) {
  if (!form) return null;
  return (
    <div className="flex gap-1.5">
      {form.split("").map((char, i) => {
        let color = "bg-secondary text-secondary-foreground";
        if (char === "W") color = "bg-primary text-primary-foreground";
        else if (char === "L") color = "bg-destructive text-destructive-foreground";
        return (
          <span
            key={i}
            className={`flex items-center justify-center w-6 h-6 text-xs font-bold rounded-sm ${color}`}
          >
            {char}
          </span>
        );
      })}
    </div>
  );
}

function MarketCard({
  market,
  index,
}: {
  market: {
    market: string;
    icon: string;
    options: { label: string; percentage: number }[];
    recommended: string;
    reasoning: string;
    confidence: number;
  };
  index: number;
}) {
  const maxPct = Math.max(...market.options.map((o) => o.percentage));

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06 }}
    >
      <Card className="overflow-hidden border-border/60 hover:border-primary/30 transition-colors">
        <CardHeader className="pb-3 bg-secondary/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">{market.icon}</span>
              <span className="font-bold text-sm md:text-base">{market.market}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-mono">
                {market.confidence}% confidence
              </span>
              <div
                className={`w-2 h-2 rounded-full ${
                  market.confidence >= 70
                    ? "bg-primary"
                    : market.confidence >= 50
                    ? "bg-amber-500"
                    : "bg-destructive"
                }`}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          {market.options.map((option, i) => {
            const isRecommended = option.label === market.recommended;
            const isHighest = option.percentage === maxPct;
            return (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-1.5">
                    {isRecommended && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                    )}
                    <span
                      className={`font-medium ${
                        isRecommended ? "text-primary" : "text-foreground/80"
                      }`}
                    >
                      {option.label}
                    </span>
                    {isRecommended && (
                      <Badge className="text-[10px] px-1.5 py-0 h-4 bg-primary/20 text-primary border-primary/30 font-semibold">
                        BEST BET
                      </Badge>
                    )}
                  </div>
                  <span
                    className={`font-mono font-bold text-sm ${
                      isHighest ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {option.percentage}%
                  </span>
                </div>
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${option.percentage}%` }}
                    transition={{ duration: 0.9, ease: "easeOut", delay: 0.3 + index * 0.06 + i * 0.05 }}
                    className={`h-full rounded-full ${
                      isRecommended
                        ? "bg-primary"
                        : isHighest
                        ? "bg-primary/50"
                        : "bg-secondary-foreground/20"
                    }`}
                  />
                </div>
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground leading-relaxed pt-1 border-t border-border/40">
            {market.reasoning}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function FixtureDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const [predictionRequested, setPredictionRequested] = useState(false);

  const { data: fixture, isLoading: fixtureLoading } = useGetFixture(id, {
    query: { enabled: !!id, queryKey: getGetFixtureQueryKey(id) },
  });

  const {
    data: prediction,
    isLoading: predictionLoading,
    error: predictionError,
  } = useGetFixturePrediction(id, {
    query: {
      enabled: !!id && predictionRequested,
      queryKey: getGetFixturePredictionQueryKey(id),
      retry: false,
      staleTime: 1000 * 60 * 10,
    },
  });

  const { data: stats, isLoading: statsLoading } = useGetFixtureStats(id, {
    query: { enabled: !!id, queryKey: getGetFixtureStatsQueryKey(id) },
  });

  if (fixtureLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!fixture) {
    return (
      <div className="py-12 text-center">
        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Fixture not found</h2>
        <Link href="/" className="text-primary hover:underline">
          Return to Home
        </Link>
      </div>
    );
  }

  const isLive = ["1H", "2H", "HT", "ET", "P"].includes(
    fixture.statusShort || ""
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-16" dir="auto">
      <Link
        href="/"
        className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 mr-2 transition-transform group-hover:-translate-x-1" />
        Back to Matches
      </Link>

      {/* Match Header */}
      <Card className="bg-card border-card-border overflow-hidden relative">
        {isLive && (
          <div className="absolute top-0 left-0 w-full h-1 bg-primary animate-pulse" />
        )}
        <CardContent className="p-6 md:p-10">
          <div className="flex flex-col items-center justify-center gap-6">
            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className="text-muted-foreground bg-background font-mono uppercase tracking-widest border-border/50"
              >
                {fixture.leagueName}
              </Badge>
              {isLive && (
                <Badge
                  variant="default"
                  className="bg-primary/20 text-primary border border-primary/30 flex items-center gap-1.5 font-mono"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  {fixture.elapsed}' LIVE
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-center w-full max-w-3xl gap-4 md:gap-12">
              {/* Home */}
              <div className="flex-1 flex flex-col items-center gap-4">
                <div className="w-20 h-20 md:w-28 md:h-28 rounded-2xl bg-secondary/50 flex items-center justify-center p-4 border border-border/50 shadow-inner">
                  <img
                    src={fixture.homeTeam.logo}
                    alt={fixture.homeTeam.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                <h2 className="text-lg md:text-2xl font-bold text-center leading-tight">
                  {fixture.homeTeam.name}
                </h2>
              </div>

              {/* Score */}
              <div className="flex flex-col items-center justify-center px-4">
                <div className="text-4xl md:text-6xl font-black font-mono tracking-tighter tabular-nums flex items-center gap-3">
                  <span>{fixture.homeGoals ?? "-"}</span>
                  <span className="text-muted-foreground/50 font-sans text-2xl md:text-4xl">
                    :
                  </span>
                  <span>{fixture.awayGoals ?? "-"}</span>
                </div>
                <span className="mt-2 text-sm font-medium text-muted-foreground uppercase tracking-widest">
                  {fixture.statusShort}
                </span>
                {fixture.venue && (
                  <span className="mt-1 text-xs text-muted-foreground/60">
                    📍 {fixture.venue}
                  </span>
                )}
              </div>

              {/* Away */}
              <div className="flex-1 flex flex-col items-center gap-4">
                <div className="w-20 h-20 md:w-28 md:h-28 rounded-2xl bg-secondary/50 flex items-center justify-center p-4 border border-border/50 shadow-inner">
                  <img
                    src={fixture.awayTeam.logo}
                    alt={fixture.awayTeam.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                <h2 className="text-lg md:text-2xl font-bold text-center leading-tight">
                  {fixture.awayTeam.name}
                </h2>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Predict Button or Results */}
      <AnimatePresence mode="wait">
        {!predictionRequested ? (
          <motion.div
            key="predict-btn"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center gap-4 py-8"
          >
            <div className="text-center space-y-2 mb-2">
              <h3 className="text-lg font-semibold text-muted-foreground">
                Ready for AI-powered predictions?
              </h3>
              <p className="text-sm text-muted-foreground/70">
                Get 10 markets analyzed by Gemini AI with probabilities and recommendations
              </p>
            </div>
            <Button
              size="lg"
              onClick={() => setPredictionRequested(true)}
              className="px-10 py-6 text-lg font-bold gap-3 bg-primary hover:bg-primary/90 shadow-[0_0_30px_-10px_rgba(34,197,94,0.5)] hover:shadow-[0_0_40px_-10px_rgba(34,197,94,0.7)] transition-all"
            >
              <BrainCircuit className="w-6 h-6" />
              توقع بالذكاء الاصطناعي
              <Sparkles className="w-5 h-5" />
            </Button>
          </motion.div>
        ) : predictionLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-5 py-12"
          >
            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                <BrainCircuit className="w-8 h-8 text-primary" />
              </div>
              <Loader2 className="w-20 h-20 absolute -top-2 -left-2 text-primary/30 animate-spin" />
            </div>
            <div className="text-center space-y-1">
              <p className="font-semibold text-foreground">Gemini AI is analyzing...</p>
              <p className="text-sm text-muted-foreground">
                Crunching stats, form, and H2H data across 10 markets
              </p>
            </div>
            <div className="flex gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-primary"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </div>
          </motion.div>
        ) : predictionError ? (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4 py-8"
          >
            <AlertCircle className="w-10 h-10 text-destructive" />
            <p className="text-muted-foreground text-center">
              Failed to generate predictions. Please try again.
            </p>
            <Button
              variant="outline"
              onClick={() => setPredictionRequested(false)}
            >
              Try Again
            </Button>
          </motion.div>
        ) : prediction ? (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Top Pick Banner */}
            <Card className="border-primary/40 bg-primary/5 shadow-[0_0_40px_-15px_rgba(34,197,94,0.3)]">
              <CardContent className="p-5 flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Star className="w-5 h-5 text-primary fill-primary" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-primary uppercase tracking-wider">
                    🏅 Top Pick — Best Bet
                  </p>
                  <p className="font-bold text-foreground text-base leading-snug">
                    {prediction.topPick}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Overall Analysis */}
            <Card className="border-border/50">
              <CardHeader className="pb-3 bg-secondary/20">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BrainCircuit className="w-5 h-5 text-primary" />
                  AI Match Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <p className="text-sm md:text-base text-foreground/90 leading-relaxed">
                  {prediction.overallAnalysis}
                </p>
              </CardContent>
            </Card>

            {/* Market Predictions Grid */}
            <div>
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Prediction Markets
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {prediction.markets?.map((market, i) => (
                  <MarketCard key={i} market={market} index={i} />
                ))}
              </div>
            </div>

            <p className="text-xs text-muted-foreground/50 text-center">
              Generated at {new Date(prediction.generatedAt).toLocaleTimeString()} — AI predictions are for informational purposes only
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Stats Column */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {statsLoading ? (
          <>
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </>
        ) : stats ? (
          <>
            {/* Team Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  Recent Form
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{stats.homeForm.team}</span>
                    <span className="text-sm text-muted-foreground font-mono">
                      {stats.homeForm.wins}W {stats.homeForm.draws}D {stats.homeForm.losses}L
                    </span>
                  </div>
                  <FormDots form={stats.homeForm.form} />
                  <p className="text-xs text-muted-foreground">
                    GF: {stats.homeForm.goalsFor} · GA: {stats.homeForm.goalsAgainst}
                  </p>
                </div>
                <div className="w-full h-px bg-border" />
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{stats.awayForm.team}</span>
                    <span className="text-sm text-muted-foreground font-mono">
                      {stats.awayForm.wins}W {stats.awayForm.draws}D {stats.awayForm.losses}L
                    </span>
                  </div>
                  <FormDots form={stats.awayForm.form} />
                  <p className="text-xs text-muted-foreground">
                    GF: {stats.awayForm.goalsFor} · GA: {stats.awayForm.goalsAgainst}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* H2H */}
            {stats.h2h && stats.h2h.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <History className="w-5 h-5 text-primary" />
                    Head to Head
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.h2h.map((match, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-secondary/50 border border-border/50"
                      >
                        <span className="font-mono text-muted-foreground">
                          {format(new Date(match.date), "MMM yyyy")}
                        </span>
                        <div className="flex items-center gap-2 font-medium">
                          <span className="text-right w-20 truncate text-xs">{match.homeTeam}</span>
                          <Badge
                            variant="outline"
                            className="bg-background px-1.5 py-0 tabular-nums border-border text-xs"
                          >
                            {match.homeGoals} - {match.awayGoals}
                          </Badge>
                          <span className="w-20 truncate text-xs">{match.awayTeam}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
