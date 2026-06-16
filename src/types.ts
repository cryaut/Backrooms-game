export interface ZoneType {
  id: string;
  name: string;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
  complexity: string;
  soundBuzz: number; // Hz for ambient sound
  lightStatus: 'stable' | 'flickering' | 'broken' | 'dark';
}

export interface DesignPillar {
  title: string;
  tag: string;
  icon: string;
  description: string;
  gameplay: string;
  art: string;
  narrative: string;
  playerExperience: string;
}

export interface ProjectConstraint {
  id: string;
  category: 'mechanics' | 'art' | 'tech' | 'narrative';
  rule: string;
  justification: string;
  impactIfBroken: string;
}
