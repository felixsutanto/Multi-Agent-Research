// Example questions shown on the home page and in the research form.
export const PresetCategory = Object.freeze({
  BUSINESS: 'business',
  ACADEMIC: 'academic',
  TECHNICAL: 'technical',
  GENERAL: 'general',
} as const);

export type PresetCategoryCode = (typeof PresetCategory)[keyof typeof PresetCategory];

export interface ResearchPreset {
  id: string;
  title: string;
  description: string;
  query: string;
  category: PresetCategoryCode;
}

export const RESEARCH_PRESETS: readonly ResearchPreset[] = [
  {
    id: 'ev-policy',
    title: 'EV Policy Analysis',
    description: 'Analyze electric vehicle policy impacts on the automotive industry',
    query:
      "Analyze Indonesia's 2026 electric vehicle policy and its impact on the automotive industry, including market trends, consumer adoption, and manufacturing changes.",
    category: PresetCategory.BUSINESS,
  },
  {
    id: 'ai-market',
    title: 'AI Market Research',
    description: 'AI market analysis with trends and forecasts',
    query:
      'Conduct a comprehensive market analysis of the artificial intelligence industry in Southeast Asia, including major players, investment trends, and growth projections for 2026-2030.',
    category: PresetCategory.BUSINESS,
  },
  {
    id: 'climate-tech',
    title: 'Climate Tech Innovation',
    description: 'Research emerging climate technologies and solutions',
    query:
      'Research the latest innovations in climate technology, focusing on carbon capture, renewable energy storage, and sustainable agriculture solutions being developed globally.',
    category: PresetCategory.TECHNICAL,
  },
  {
    id: 'fintech-regulation',
    title: 'Fintech Regulations',
    description: 'Analyze fintech regulations in Indonesia',
    query:
      'Analyze the current regulatory framework for fintech companies in Indonesia, including digital banking, cryptocurrency, and payment systems regulations.',
    category: PresetCategory.BUSINESS,
  },
  {
    id: 'quantum-computing',
    title: 'Quantum Computing',
    description: 'Latest developments in quantum computing research',
    query:
      'Provide an overview of the latest developments in quantum computing, including recent breakthroughs, commercial applications, and leading research institutions.',
    category: PresetCategory.ACADEMIC,
  },
  {
    id: 'healthcare-ai',
    title: 'AI in Healthcare',
    description: 'AI applications in healthcare delivery',
    query:
      'Research how artificial intelligence is being applied in healthcare, including diagnostic tools, drug discovery, patient care optimization, and ethical considerations.',
    category: PresetCategory.TECHNICAL,
  },
  {
    id: 'cybersecurity',
    title: 'Cybersecurity Trends',
    description: 'Emerging cybersecurity threats and solutions',
    query:
      'Analyze emerging cybersecurity threats for 2026, including AI-powered attacks, ransomware evolution, and enterprise security solutions.',
    category: PresetCategory.TECHNICAL,
  },
  {
    id: 'sustainable-fashion',
    title: 'Sustainable Fashion',
    description: 'Sustainability trends in the fashion industry',
    query:
      'Investigate the sustainable fashion movement, including circular economy practices, eco-friendly materials, and consumer behavior shifts toward ethical fashion.',
    category: PresetCategory.GENERAL,
  },
];
