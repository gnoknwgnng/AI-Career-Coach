import { supabase } from "../supabaseClient";

export async function upsertUserProfile(user) {
  if (!user) {
    return null;
  }

  const payload = {
    id: user.id,
    name: user.user_metadata?.full_name || user.user_metadata?.name || "Career Learner",
    email: user.email
  };

  const { data, error } = await supabase.from("users").upsert(payload).select().single();
  if (error) {
    console.error("Failed to upsert users table:", error.message);
    return null;
  }
  return data;
}

export async function getUserProfile(userId) {
  const { data, error } = await supabase.from("users").select("*").eq("id", userId).single();
  if (error) {
    throw error;
  }
  return data;
}

export async function updateUserCareerSnapshot(userId, updates) {
  const { data, error } = await supabase
    .from("users")
    .update(updates)
    .eq("id", userId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function uploadResume(userId, file) {
  const filePath = `${userId}/${Date.now()}-${file.name}`;
  const { data, error } = await supabase.storage.from("resumes").upload(filePath, file, {
    cacheControl: "3600",
    upsert: false
  });

  if (error) {
    throw error;
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from("resumes")
    .createSignedUrl(data.path, 60 * 60 * 24 * 7);

  if (signedError) {
    throw signedError;
  }

  return {
    path: data.path,
    signedUrl: signedData.signedUrl
  };
}

export async function saveSkillAnalysis(userId, analysis) {
  const payload = {
    user_id: userId,
    known_skills: analysis.knownSkills,
    missing_skills: analysis.missingSkills,
    feasibility: analysis.feasibility
  };

  const { data, error } = await supabase.from("skill_analysis").insert(payload).select().single();
  if (error) {
    throw error;
  }
  return data;
}

export async function getLatestSkillAnalysis(userId) {
  const { data, error } = await supabase
    .from("skill_analysis")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return data;
}

export async function saveRoadmap(userId, roadmap) {
  const payload = {
    user_id: userId,
    roadmap,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from("learning_paths")
    .upsert(payload, { onConflict: "user_id" })
    .select()
    .single();

  if (error) {
    throw error;
  }
  return data;
}

export async function getRoadmap(userId) {
  const { data, error } = await supabase
    .from("learning_paths")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return data;
}

export async function getProgress(userId) {
  const { data, error } = await supabase.from("progress").select("*").eq("user_id", userId).maybeSingle();

  if (error) {
    throw error;
  }

  return (
    data || {
      user_id: userId,
      completed_topics: [],
      quiz_scores: [],
      weak_areas: []
    }
  );
}

export async function saveProgress(userId, progressPatch) {
  const current = await getProgress(userId);

  const nextPayload = {
    user_id: userId,
    completed_topics: progressPatch.completed_topics ?? current.completed_topics,
    quiz_scores: progressPatch.quiz_scores ?? current.quiz_scores,
    weak_areas: progressPatch.weak_areas ?? current.weak_areas
  };

  const { data, error } = await supabase
    .from("progress")
    .upsert(nextPayload, { onConflict: "user_id" })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getProjects(userId) {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }
  return data;
}

export async function saveProject(userId, project) {
  const payload = {
    user_id: userId,
    title: project.title,
    description: project.description,
    github_link: project.github_link ?? null,
    score: project.score ?? null
  };

  const { data, error } = await supabase.from("projects").insert(payload).select().single();
  if (error) {
    throw error;
  }
  return data;
}

export function buildAdaptiveSettings(progress) {
  const scores = progress?.quiz_scores ?? [];
  const avgScore = scores.length > 0 ? scores.reduce((acc, score) => acc + score, 0) / scores.length : 0;

  if (avgScore >= 80) {
    return {
      difficulty: "Intermediate to advanced",
      speed: "Fast-track mode",
      contentStyle: "More projects and fewer basics"
    };
  }

  if (avgScore >= 55) {
    return {
      difficulty: "Intermediate",
      speed: "Balanced speed",
      contentStyle: "Mix of concept refresh + projects"
    };
  }

  return {
    difficulty: "Beginner-friendly",
    speed: "Slower pace",
    contentStyle: "More fundamentals and guided practice"
  };
}
