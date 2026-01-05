import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface FeatureToggle {
  feature_key: string;
  is_enabled: boolean;
}

// Cache for feature toggles
let featureCache: Record<string, boolean> = {};
let cacheInitialized = false;

export const useFeatureToggle = (featureKey?: string) => {
  const [features, setFeatures] = useState<Record<string, boolean>>(featureCache);
  const [loading, setLoading] = useState(!cacheInitialized);

  useEffect(() => {
    if (!cacheInitialized) {
      fetchFeatures();
    }
  }, []);

  const fetchFeatures = async () => {
    try {
      const { data, error } = await supabase
        .from("feature_toggles")
        .select("feature_key, is_enabled");

      if (error) throw error;

      const featureMap = (data || []).reduce((acc, feature) => {
        acc[feature.feature_key] = feature.is_enabled;
        return acc;
      }, {} as Record<string, boolean>);

      featureCache = featureMap;
      cacheInitialized = true;
      setFeatures(featureMap);
    } catch (error) {
      console.error("Error fetching feature toggles:", error);
    } finally {
      setLoading(false);
    }
  };

  const isEnabled = useCallback(
    (key: string): boolean => {
      return features[key] ?? false;
    },
    [features]
  );

  const refetch = useCallback(() => {
    cacheInitialized = false;
    fetchFeatures();
  }, []);

  // If a specific feature key is provided, return its status
  if (featureKey) {
    return {
      isEnabled: features[featureKey] ?? false,
      loading,
      refetch,
    };
  }

  // Otherwise return the full feature toggle interface
  return {
    features,
    isEnabled,
    loading,
    refetch,
  };
};

// Utility function for checking features outside of React components
export const checkFeature = async (featureKey: string): Promise<boolean> => {
  if (cacheInitialized && featureCache[featureKey] !== undefined) {
    return featureCache[featureKey];
  }

  try {
    const { data, error } = await supabase
      .from("feature_toggles")
      .select("is_enabled")
      .eq("feature_key", featureKey)
      .single();

    if (error) throw error;
    return data?.is_enabled ?? false;
  } catch (error) {
    console.error("Error checking feature:", error);
    return false;
  }
};
