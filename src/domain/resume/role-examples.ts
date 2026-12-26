import type { Language } from '../i18n/languages';
import type { ResumeData } from './types';

// Finished resumes for one kind of job, to start from and rewrite. The people, employers and
// numbers are invented. They are written in English (not translated yet).

export const ROLE_EXAMPLE_LANGUAGE: Language = 'en';

export interface RoleExample {
  id: string;
  /** The job, also the title of the resume made from it. Part of the English content. */
  title: string;
  templateId: string;
  data: ResumeData;
}

export const ROLE_EXAMPLES: readonly RoleExample[] = [
  {
    id: 'ai-engineer',
    title: 'AI Engineer',
    templateId: 'tech-architect',
    data: {
      name: 'Maya Lindqvist',
      contact: {
        phone: '(555) 201-3344',
        email: 'maya.lindqvist@example.com',
        location: 'Austin, TX',
        linkedin: 'linkedin.com/in/example-maya',
        website: 'maya.example.com',
      },
      summary: {
        tagline: 'AI engineer who takes language-model features from prototype to production.',
        bullets: [
          'Six years in software and machine learning, the last three building with large language models.',
          'Focused on measured quality: every release ships with an evaluation set, cost limits and monitoring.',
        ],
        skills: ['Python', 'LLM Applications', 'Retrieval-Augmented Generation (RAG)', 'PyTorch', 'Evaluation', 'FastAPI', 'PostgreSQL', 'Docker', 'AWS'],
      },
      experience: [
        {
          title: 'AI Engineer',
          company: 'Northwind Labs',
          location: 'Austin, TX',
          start: 'Apr 2023',
          end: 'Present',
          summary: '',
          bullets: [
            'Built a support assistant with retrieval over 40,000 help articles that resolves 38% of tickets without an agent.',
            'Created an evaluation suite of 1,200 real questions, raising answer accuracy from 71% to 89% in two quarters.',
            'Reduced model cost per request by 55% through caching, shorter prompts and a smaller model for simple questions.',
            'Added checks for prompt injection and personal data before any answer reaches a customer.',
          ],
        },
        {
          title: 'Machine Learning Engineer',
          company: 'Bluefield Analytics',
          location: 'Denver, CO',
          start: 'Jul 2020',
          end: 'Mar 2023',
          summary: '',
          bullets: [
            'Developed a document classifier in PyTorch that sorts 25,000 invoices a day with 96% precision.',
            'Automated training and deployment with Docker and GitHub Actions, cutting release time from days to one hour.',
            'Improved search ranking with text embeddings, increasing clicks on the first result by 17%.',
          ],
        },
      ],
      education: [
        { degree: 'Bachelor of Science in Computer Science', school: 'Lakeside University', location: 'Denver, CO', date: '2020', honors: '' },
      ],
      certifications: [],
      languages: ['English (Native)', 'Swedish (B2)'],
      projects: [
        {
          name: 'Open Eval Kit',
          description: 'Open-source tool for testing language-model answers',
          bullets: ['Created a command-line tool that compares two prompts on the same questions and reports the difference.'],
        },
      ],
      awards: [],
    },
  },
  {
    id: 'forward-deployed-engineer',
    title: 'Forward Deployed Engineer',
    templateId: 'tech-builder',
    data: {
      name: 'Daniel Okoro',
      contact: {
        phone: '(555) 418-9072',
        email: 'daniel.okoro@example.com',
        location: 'New York, NY',
        linkedin: 'linkedin.com/in/example-daniel',
        website: 'daniel.example.com',
      },
      summary: {
        tagline: 'Forward deployed engineer who builds with customers on site and ships to production.',
        bullets: [
          'Seven years between engineering and customers, from first workshop to daily use by the whole team.',
          'Comfortable with unclear problems, messy data, strict security reviews and senior stakeholders.',
        ],
        skills: ['Python', 'TypeScript', 'SQL', 'System Integration', 'Data Pipelines', 'React', 'Kubernetes', 'Customer Discovery', 'Technical Communication'],
      },
      experience: [
        {
          title: 'Forward Deployed Engineer',
          company: 'Harbor Systems',
          location: 'New York, NY',
          start: 'Feb 2022',
          end: 'Present',
          summary: '',
          bullets: [
            'Led deployments at 9 enterprise customers in logistics and healthcare, each live within 10 weeks.',
            'Built data pipelines from 14 customer systems, replacing a weekly manual report with hourly updates.',
            'Designed a scheduling tool with hospital staff on site that cut planning time by 60%.',
            'Launched 5 customer requests as standard product features together with the core engineering team.',
          ],
        },
        {
          title: 'Solutions Engineer',
          company: 'Cedar Cloud',
          location: 'Boston, MA',
          start: 'Aug 2019',
          end: 'Jan 2022',
          summary: '',
          bullets: [
            'Delivered 30 technical pilots with customer teams, and 21 of them became paid contracts.',
            'Developed a reusable integration library in TypeScript that shortened new setups from 3 weeks to 4 days.',
            'Resolved urgent production incidents with customers and wrote the follow-up for their leadership.',
          ],
        },
      ],
      education: [
        { degree: 'Bachelor of Engineering in Software Engineering', school: 'Easton Institute of Technology', location: 'Boston, MA', date: '2019', honors: '' },
      ],
      certifications: [],
      languages: ['English (Native)', 'French (B1)'],
      projects: [
        {
          name: 'Field Notes',
          description: 'Internal tool for sharing what was learned at customers',
          bullets: ['Created a searchable log of 200 customer findings, used every week by product and sales.'],
        },
      ],
      awards: [],
    },
  },
];

export const findRoleExample = (id: string): RoleExample | undefined => ROLE_EXAMPLES.find((example) => example.id === id);
