package com.pmh.platform.domain;

public final class SeparationOfDuties {
    private SeparationOfDuties() {}
    public static boolean mayApprove(String makerSubject, String checkerSubject) {
        return makerSubject != null && !makerSubject.isBlank()
                && checkerSubject != null && !checkerSubject.isBlank()
                && !makerSubject.equals(checkerSubject);
    }
}
