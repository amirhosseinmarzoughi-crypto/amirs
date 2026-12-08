export type NewsSourceConfig = {
  name: string;
  baseUrl: string;
  feedUrl: string;
  language: string;
  allowedHosts: string[];
};

export const NEWS_SOURCES: NewsSourceConfig[] = [
  {
    name: "BBC Sport",
    baseUrl: "https://www.bbc.co.uk",
    feedUrl: "https://feeds.bbci.co.uk/sport/rss.xml",
    language: "en",
    allowedHosts: ["bbc.co.uk", "bbc.com"]
  },
  {
    name: "BBC Health",
    baseUrl: "https://www.bbc.co.uk",
    feedUrl: "https://feeds.bbci.co.uk/news/health/rss.xml",
    language: "en",
    allowedHosts: ["bbc.co.uk", "bbc.com"]
  },
  {
    name: "BBC Science",
    baseUrl: "https://www.bbc.co.uk",
    feedUrl: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml",
    language: "en",
    allowedHosts: ["bbc.co.uk", "bbc.com"]
  },
  {
    name: "The Guardian Sport",
    baseUrl: "https://www.theguardian.com",
    feedUrl: "https://www.theguardian.com/uk/sport/rss",
    language: "en",
    allowedHosts: ["theguardian.com"]
  },
  {
    name: "Sky Sports",
    baseUrl: "https://www.skysports.com",
    feedUrl: "https://www.skysports.com/rss/12040",
    language: "en",
    allowedHosts: ["skysports.com"]
  },
  {
    name: "ScienceDaily Health",
    baseUrl: "https://www.sciencedaily.com",
    feedUrl: "https://www.sciencedaily.com/rss/health_medicine.xml",
    language: "en",
    allowedHosts: ["sciencedaily.com"]
  }
];
