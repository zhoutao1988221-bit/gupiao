import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StrategiesPage from '../StrategiesPage';

const {
  listSkills,
  toggleSkill,
  deleteSkill,
  listBlueprints,
} = vi.hoisted(() => ({
  listSkills: vi.fn(),
  toggleSkill: vi.fn(),
  deleteSkill: vi.fn(),
  listBlueprints: vi.fn(),
}));

vi.mock('../../api/strategies', () => ({
  strategiesApi: {
    listSkills,
    getSkill: vi.fn(),
    createSkill: vi.fn(),
    updateSkill: vi.fn(),
    deleteSkill,
    toggleSkill,
    listBlueprints,
    getBlueprint: vi.fn(),
    updateBlueprint: vi.fn(),
  },
}));

vi.mock('../../api/portfolio', () => ({
  portfolioApi: {
    getAccounts: vi.fn().mockResolvedValue({ accounts: [] }),
  },
}));

const skill = {
  name: 'trend-follow',
  displayName: 'Trend Follow',
  description: 'Follow the trend',
  instructions: 'When MA20 crosses above MA60, enter long',
  category: 'trend',
  coreRules: [1, 2, 7],
  requiredTools: ['get_daily_history'],
  aliases: ['tf'],
  enabled: false,
  source: 'builtin',
  entrypoint: '',
  userInvocable: true,
  defaultActive: true,
  defaultRouter: false,
  defaultPriority: 50,
  marketRegimes: ['trending_up'],
};

const blueprint = {
  region: 'us',
  title: 'US Market Regime Strategy',
  positioning: 'Focus on index trend',
  principles: ['Read market regime first'],
  dimensions: [
    { name: 'Trend Regime', objective: 'Classify the market', checkpoints: ['Aligned', 'Volume confirmed'] },
  ],
  actionFramework: ['Risk-on: breakout'],
};

beforeEach(() => {
  vi.clearAllMocks();
  listSkills.mockResolvedValue({ skills: [skill], total: 1 });
  toggleSkill.mockResolvedValue({ ...skill, defaultActive: false });
  deleteSkill.mockResolvedValue({ deleted: true });
  listBlueprints.mockResolvedValue({ blueprints: [blueprint], total: 1 });
});

describe('StrategiesPage', () => {
  it('renders skill list on load', async () => {
    render(<StrategiesPage />);
    await waitFor(() => {
      expect(screen.getByText('Trend Follow')).toBeInTheDocument();
    });
    expect(screen.getByText('trend-follow')).toBeInTheDocument();
  });

  it('toggles skill default_active when toggle button clicked', async () => {
    render(<StrategiesPage />);
    await waitFor(() => {
      expect(screen.getByText('Trend Follow')).toBeInTheDocument();
    });

    const toggleBtn = screen.getByTestId('toggle-skill-trend-follow');
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(toggleSkill).toHaveBeenCalledWith('trend-follow');
    });
  });

  it('opens delete confirm dialog and deletes skill', async () => {
    render(<StrategiesPage />);
    await waitFor(() => {
      expect(screen.getByText('Trend Follow')).toBeInTheDocument();
    });

    const deleteBtn = screen.getByTestId('delete-skill-trend-follow');
    fireEvent.click(deleteBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /确认删除/ })).toBeInTheDocument();
    });

    const confirmBtn = screen.getByRole('button', { name: /确认删除/ });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(deleteSkill).toHaveBeenCalledWith('trend-follow');
    });
  });

  it('shows blueprints when blueprints tab clicked', async () => {
    render(<StrategiesPage />);
    await waitFor(() => {
      expect(screen.getByText('Trend Follow')).toBeInTheDocument();
    });

    const bpTab = screen.getByRole("button", { name: /市场复盘蓝图/i });
    fireEvent.click(bpTab);

    await waitFor(() => {
      expect(listBlueprints).toHaveBeenCalled();
    });
  });
});
