import { useState } from "react";
import {
  IconCanopy,
  IconStructure,
  IconRiver,
  IconStrata,
  IconGovPillar,
  IconShieldCheck,
} from "../icons";
import { Disclaimer } from "../ui";

interface PortalItem {
  problem: string;
  department: string;
  portal_name: string;
  url: string;
  iconType: "canopy" | "structure" | "river" | "strata" | "pillar";
  description: string;
}

const DEFAULT_PORTALS: PortalItem[] = [
  {
    problem: "Tree Cutting & Forest Loss",
    department: "State Forest Department / MoEFCC",
    portal_name: "PARIVESH - Environmental Grievances",
    url: "https://parivesh.nic.in",
    iconType: "canopy",
    description: "Official portal for reporting tree cutting, illegal forest clearing, and protected sanctuary concerns.",
  },
  {
    problem: "Illegal Construction & Encroachment",
    department: "Municipal Corporation / Town Planning",
    portal_name: "Aaple Sarkar / MahaOnline Grievance Portal",
    url: "https://aaplesarkar.mahaonline.gov.in",
    iconType: "structure",
    description: "Submit official complaints regarding unauthorized structures, building violations, and public land grabbing.",
  },
  {
    problem: "Water Body Issue & Canal Blocking",
    department: "Irrigation & Water Resources Department",
    portal_name: "Water Resources Department Grievance Cell",
    url: "https://wrd.maharashtra.gov.in",
    iconType: "river",
    description: "Report encroachment onto riverbeds, natural wetlands, reservoirs, or unauthorized alteration of water channels.",
  },
  {
    problem: "Illegal Mining, Quarrying & Sand Extraction",
    department: "Directorate of Geology & Mining",
    portal_name: "MahaMining Portal",
    url: "https://mahamining.gov.in",
    iconType: "strata",
    description: "Official redressal portal for unpermitted stone quarrying, earth excavation, and riverbed sand extraction.",
  },
  {
    problem: "General Citizen Grievances & Appeals",
    department: "Department of Administrative Reforms (Govt of India)",
    portal_name: "CPGRAMS - Centralized Public Grievance Portal",
    url: "https://pgportal.gov.in",
    iconType: "pillar",
    description: "National grievance appellate portal for escalating unresolved state or central departmental matters.",
  },
];

export default function OfficialLinks() {
  const [portals] = useState<PortalItem[]>(DEFAULT_PORTALS);

  const renderIcon = (type: PortalItem["iconType"]) => {
    switch (type) {
      case "canopy":
        return <IconCanopy size={21} className="text-[#526B50]" />;
      case "structure":
        return <IconStructure size={21} className="text-[#526B50]" />;
      case "river":
        return <IconRiver size={21} className="text-[#526B50]" />;
      case "strata":
        return <IconStrata size={21} className="text-[#80602C]" />;
      case "pillar":
      default:
        return <IconGovPillar size={21} className="text-[#354638]" />;
    }
  };

  return (
    <main className="page-enter mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="mb-7 border-b border-[#D8DCCF] pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.17em] text-[#526B50]">
              <IconGovPillar size={15} />
              <span>Government services directory</span>
              <span className="text-[#A3AA9A]">/</span>
              <span className="font-mono tracking-wider">PUBLIC GRIEVANCE</span>
            </div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#26372C] sm:text-4xl">
              Official reporting channels
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#687267]">
              Departmental portals for submitting environmental, land-use and public-service grievances through the relevant government authority.
            </p>
          </div>
          <div className="w-fit border border-[#D8DCCF] bg-[#F7F8F4] px-3 py-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#687267]">Directory</p>
            <p className="mt-0.5 text-sm font-semibold text-[#354638]">5 listed channels</p>
          </div>
        </div>
      </header>

      <section className="mb-7 border border-[#D9C8A5] bg-[#FAF6EC] px-4 py-4 sm:px-5" aria-labelledby="filing-disclaimer-title">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border border-[#D9C8A5] bg-[#F5EEDC] text-[#80602C]">
            <IconShieldCheck size={19} />
          </div>
          <div>
            <h2 id="filing-disclaimer-title" className="text-sm font-semibold text-[#604C2C]">
              Important information before filing
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#6E624D]">
              You will be directed to an external government department portal. BhuRakshak provides satellite AI evidence and preliminary cadastral monitoring; it does not replace legal complaints filed through formal state portals. Include your <strong className="font-semibold text-[#554326]">BhuRakshak Petition ID</strong> when submitting a formal grievance.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="portal-directory-title">
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#75816F]">Department directory</p>
            <h2 id="portal-directory-title" className="mt-1 text-xl font-semibold text-[#293B2E]">
              Select a reporting channel
            </h2>
          </div>
          <p className="text-xs text-[#7A8377]">External government websites</p>
        </div>

        <div className="divide-y divide-[#E3E7DE] border border-[#D8DCCF] bg-white">
          {portals.map((item, idx) => (
            <article key={item.problem} className="px-4 py-5 transition-colors hover:bg-[#FAFBF8] sm:px-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#D8DCCF] bg-[#F5F7F2]">
                    {renderIcon(item.iconType)}
                  </div>
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#526B50]">
                        REF. 0{idx + 1}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-[#A3AA9A]" />
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A8377]">
                        {item.problem}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold leading-snug text-[#293B2E] sm:text-lg">
                      {item.department}
                    </h3>
                    <p className="mt-1 max-w-3xl text-sm leading-5 text-[#687267]">
                      {item.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Portal</span>
                      <span className="text-sm font-medium text-[#465947]">{item.portal_name}</span>
                    </div>
                    <p className="mt-1 break-all font-mono text-[11px] text-[#879184]">{item.url}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end border-t border-[#EDF0E9] pt-3 lg:border-0 lg:pt-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${item.portal_name} in a new tab`}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 border border-[#425D45] bg-[#425D45] px-4 text-xs font-semibold text-white transition-colors hover:border-[#304735] hover:bg-[#304735] focus:outline-none focus:ring-2 focus:ring-[#82977C] focus:ring-offset-2 sm:w-auto"
                  >
                    <span>Open official portal</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-8 border-t border-[#D8DCCF] pt-5">
        <Disclaimer />
      </div>
    </main>
  );
}
