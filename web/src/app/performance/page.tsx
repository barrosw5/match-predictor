import type { Metadata } from "next";

import { PerformanceView } from "@/components/performance-view";
import { getMeta, getPerformance } from "@/lib/data";
import { PageTitle } from "@/components/ui";
import { T } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "AI track record",
  description: "How many matches the model got right in the last week, month and quarter, and by how much it missed.",
};

export default function PerformancePage() {
  const perf = getPerformance();
  const meta = getMeta();
  return (
    <>
      <PageTitle title={<T en="AI track record" pt="Histórico da IA" />}>
        <T
            en="Every forecast is stored before kick-off and scored after the final whistle. Nothing is deleted or edited afterwards. Matches decided in extra time or on penalties are left out, because the 90-minute score is not known."
            pt="Cada previsão é guardada antes do jogo começar e avaliada depois do apito final. Nada é apagado nem alterado depois. Jogos decididos no prolongamento ou nos penáltis ficam de fora, porque o resultado aos 90 minutos não é conhecido."
          />
      </PageTitle>
      <PerformanceView perf={perf} valueEdge={meta.valueEdge} />
    </>
  );
}
