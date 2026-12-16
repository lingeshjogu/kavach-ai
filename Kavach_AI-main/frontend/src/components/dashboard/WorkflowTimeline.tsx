import { motion } from "framer-motion";
import {
  ArrowRight,
  FileInput,
  GraduationCap,
  Layers,
  Radar,
  ShieldCheck,
  ShieldPlus,
} from "lucide-react";
import { cardEntranceVariants, staggerContainerVariants } from "../../animations/variants";
import { Tilt3DCard } from "../common/Tilt3DCard";

const STAGES = [
  {
    step: "01",
    title: "Input & OCR",
    description: "Paste suspicious text or upload a screenshot for in-memory OCR review.",
    icon: FileInput,
  },
  {
    step: "02",
    title: "Pattern & Tone",
    description: "Agents 1 & 2 inspect manipulation tactics, template resemblance, and kill chain.",
    icon: Layers,
  },
  {
    step: "03",
    title: "Indicator Audit",
    description: "Agent 3 extracts URLs, domains, phones, and emails for safe structural checks.",
    icon: Radar,
  },
  {
    step: "04",
    title: "Risk Calibration",
    description: "Agent 4 weighs confirmed evidence and uncertainties into 4 calibrated tiers.",
    icon: ShieldCheck,
  },
  {
    step: "05",
    title: "Awareness Quiz",
    description: "Agent 5 generates a case-grounded challenge validated deterministically.",
    icon: GraduationCap,
  },
  {
    step: "06",
    title: "Response Playbook",
    description: "Agent 6 prepares containment steps, forensic highlights, and reporting links.",
    icon: ShieldPlus,
  },
];

export function WorkflowTimeline() {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
    >
      {STAGES.map((stage, idx) => {
        const Icon = stage.icon;
        return (
          <motion.div key={stage.step} variants={cardEntranceVariants} className="h-full">
            <Tilt3DCard intensity={6} className="group">
              <div className="saas-card flex h-full flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#635BFF]">
                      STEP {stage.step}
                    </span>
                    <div className="rounded-lg bg-[#EAF2FF] p-1.5 text-[#3B82F6]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h4 className="font-display mt-3 text-sm font-bold text-[#172033]">
                    {stage.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#667085]">
                    {stage.description}
                  </p>
                </div>
                {idx < STAGES.length - 1 && (
                  <div className="mt-3 hidden items-center justify-end text-slate-300 xl:flex">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            </Tilt3DCard>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
