package com.pmh.platform;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import org.junit.jupiter.api.Test;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

class ArchitectureTest {
    @Test void domainAndApplicationRemainFrameworkIndependent() {
        var classes = new ClassFileImporter().importPackages("com.pmh");
        noClasses().that().resideInAnyPackage("..domain..", "..application..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "org.springframework..", "jakarta.persistence..", "..api..", "..infrastructure..", "..security..")
                .check(classes);
    }
}
