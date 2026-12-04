import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import WorldMap from './WorldMap';
import type { BeaconDatum } from '../../types';

const beacons: BeaconDatum[] = [
  {
    id: 'sulawesi-lagaligo',
    coordinates: { lat: -1.43, lng: 121.4456 },
    visited: false,
    selected: false,
    label: 'Sulawesi',
  },
  {
    id: 'mali-sundiata',
    coordinates: { lat: 12.6392, lng: -8.0029 },
    visited: true,
    selected: false,
    label: 'Mali Empire, West Africa',
  },
];

describe('WorldMap', () => {
  it('renders an svg and calls onReady exactly once', () => {
    const onReady = vi.fn();
    render(<WorldMap rotation={[0, 0, 0]} scale={1} onReady={onReady} />);
    expect(screen.getByRole('img', { name: 'World map' })).toBeInTheDocument();
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('starts with an identity camera group and non-scaling strokes', () => {
    const { container } = render(
      <WorldMap rotation={[0, 0, 0]} scale={1} onReady={() => {}} />
    );
    const camera = screen.getByTestId('map-camera');
    expect(camera.getAttribute('transform')).toBe('translate(0 0) scale(1)');
    expect(camera.getAttribute('data-k')).toBe('1');
    expect(
      container.querySelectorAll('path[vector-effect="non-scaling-stroke"]').length
    ).toBeGreaterThan(0);
  });

  it('renders one beacon per datum and inspects lore on click', () => {
    const onBeaconClick = vi.fn();
    render(
      <WorldMap
        rotation={[0, 0, 0]}
        scale={1}
        onReady={() => {}}
        beacons={beacons}
        onBeaconClick={onBeaconClick}
      />
    );
    expect(screen.getByTestId('beacon-sulawesi-lagaligo')).toBeInTheDocument();
    expect(screen.getByTestId('beacon-mali-sundiata')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Inspect lore: Sulawesi' }));
    expect(onBeaconClick).toHaveBeenCalledWith('sulawesi-lagaligo');
  });

  it('marks the scanning ember and reveals its name on hover', () => {
    render(
      <WorldMap
        rotation={[0, 0, 0]}
        scale={1}
        onReady={() => {}}
        beacons={beacons}
        scanningId="sulawesi-lagaligo"
        onBeaconClick={() => {}}
      />
    );
    const beacon = screen.getByTestId('beacon-sulawesi-lagaligo');
    expect(beacon).toHaveAttribute('data-scanning', 'true');
    fireEvent.mouseEnter(beacon);
    expect(screen.getByText('Sulawesi')).toBeInTheDocument();
  });

  it('draws the voyage line once two locations are visited', () => {
    render(
      <WorldMap
        rotation={[0, 0, 0]}
        scale={1}
        onReady={() => {}}
        beacons={beacons}
        voyagePath={beacons.map((b) => b.coordinates)}
      />
    );
    expect(screen.getByTestId('voyage-line')).toBeInTheDocument();
  });
});
